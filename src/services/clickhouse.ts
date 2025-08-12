import { createClient, ClickHouseClient } from '@clickhouse/client';
import { ProcessedLog } from '../types';
import { RedisService } from './redis';
import { createHash } from 'crypto';

export class ClickHouseService {
  private client: ClickHouseClient;
  private batchBuffer: ProcessedLog[] = [];
  private lastFlushTime: number = Date.now();
  private flushTimer: NodeJS.Timeout | null = null;
  private redisService?: RedisService;

  constructor(
    private readonly config: {
      host: string;
      port: string;
      database: string;
      username: string;
      password: string;
      batchSize: number;
      flushInterval: number;
      maxBatchAge: number;
    },
    redisService?: RedisService
  ) {
    this.redisService = redisService;
    // Use HTTPS for production ClickHouse Cloud instances
    const protocol = process.env.CLICKHOUSE_TLS === 'true' ? 'https' : 'http';
    const host = `${protocol}://${config.host}:${config.port}`;
    
    this.client = createClient({
      host: host,
      database: config.database,
      username: config.username,
      password: config.password,
    });

    this.startPeriodicFlush();
  }

  private startPeriodicFlush(): void {
    this.flushTimer = setInterval(() => {
      if (this.batchBuffer.length > 0) {
        const batchAge = Date.now() - this.lastFlushTime;
        if (batchAge >= this.config.maxBatchAge) {
          this.flush().catch(console.error);
        }
      }
    }, this.config.flushInterval);
  }

  async addLogs(logs: ProcessedLog[]): Promise<void> {
    this.batchBuffer.push(...logs);
    
    if (this.batchBuffer.length >= this.config.batchSize) {
      await this.flush();
    }
  }

  async flush(): Promise<void> {
    if (this.batchBuffer.length === 0) return;

    const logsToInsert = [...this.batchBuffer];
    this.batchBuffer = [];
    this.lastFlushTime = Date.now();

    try {
      await this.client.insert({
        table: 'logs',
        values: logsToInsert,
        format: 'JSONEachRow',
      });
      console.log(`Flushed ${logsToInsert.length} logs to ClickHouse`);
      
      // Invalidate cache when new data is inserted
      if (this.redisService?.isConnected()) {
        await this.redisService.invalidateLogCache();
        console.log('Invalidated log cache after data insert');
      }
    } catch (error) {
      console.error('Error inserting logs to ClickHouse:', error);
      this.batchBuffer.unshift(...logsToInsert);
      throw error;
    }
  }

  private getQueryHash(sql: string, params?: any): string {
    const queryString = `${sql}:${JSON.stringify(params || {})}`;
    return createHash('sha256').update(queryString).digest('hex');
  }

  async query(sql: string, params?: any, useCache: boolean = true): Promise<any> {
    // Check Redis cache first for SELECT queries
    if (useCache && sql.trim().toUpperCase().startsWith('SELECT') && this.redisService?.isConnected()) {
      const queryHash = this.getQueryHash(sql, params);
      const cached = await this.redisService.getCachedLogQuery(queryHash);
      
      if (cached) {
        console.log(`Cache hit for query hash: ${queryHash.substring(0, 8)}...`);
        return cached;
      }
    }

    try {
      const result = await this.client.query({
        query: sql,
        format: 'JSONEachRow',
        query_params: params,
      });
      
      const data = await result.json();
      
      // Cache SELECT queries only in Redis
      if (useCache && sql.trim().toUpperCase().startsWith('SELECT') && this.redisService?.isConnected()) {
        const queryHash = this.getQueryHash(sql, params);
        await this.redisService.cacheLogQuery(queryHash, data, 300); // 5 minutes
        console.log(`Cached query result with hash: ${queryHash.substring(0, 8)}...`);
      }
      
      return data;
    } catch (error) {
      console.error('Error querying ClickHouse:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
    }
    await this.flush();
    await this.client.close();
  }
}