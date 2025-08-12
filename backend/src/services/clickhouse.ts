import { createClient, ClickHouseClient } from '@clickhouse/client';
import { ProcessedLog } from '../types';

export class ClickHouseService {
  private client: ClickHouseClient;
  private batchBuffer: ProcessedLog[] = [];
  private lastFlushTime: number = Date.now();
  private flushTimer: NodeJS.Timeout | null = null;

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
    }
  ) {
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
      
      console.log('Successfully inserted logs to ClickHouse');
    } catch (error) {
      console.error('Error inserting logs to ClickHouse:', error);
      this.batchBuffer.unshift(...logsToInsert);
      throw error;
    }
  }

  async query(sql: string, params?: any): Promise<any> {

    try {
      const result = await this.client.query({
        query: sql,
        format: 'JSONEachRow',
        query_params: params,
      });
      
      const data = await result.json();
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