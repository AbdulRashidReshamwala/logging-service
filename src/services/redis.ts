import { createClient, RedisClientType } from 'redis';

export class RedisService {
  private client: RedisClientType;
  private connected: boolean = false;
  private readonly DEFAULT_TTL = 300; // 5 minutes default TTL

  constructor(
    private readonly config: {
      host: string;
      port: number;
      password?: string;
      defaultTTL?: number;
    }
  ) {
    this.client = createClient({
      url: `redis://${config.host}:${config.port}`,
      password: config.password,
      socket: {
        reconnectStrategy: (retries) => Math.min(retries * 50, 500)
      }
    });

    this.client.on('error', (err) => {
      console.error('Redis client error:', err);
      this.connected = false;
    });

    this.client.on('connect', () => {
      console.log('Redis client connected');
      this.connected = true;
    });

    this.client.on('disconnect', () => {
      console.log('Redis client disconnected');
      this.connected = false;
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.connected) {
      await this.client.disconnect();
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  private getCacheKey(prefix: string, key: string): string {
    return `logstream:${prefix}:${key}`;
  }

  async get<T>(prefix: string, key: string): Promise<T | null> {
    if (!this.connected) return null;

    try {
      const cacheKey = this.getCacheKey(prefix, key);
      const cached = await this.client.get(cacheKey);
      
      if (cached) {
        return JSON.parse(cached) as T;
      }
      
      return null;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async set<T>(
    prefix: string, 
    key: string, 
    value: T, 
    ttl?: number
  ): Promise<boolean> {
    if (!this.connected) return false;

    try {
      const cacheKey = this.getCacheKey(prefix, key);
      const serialized = JSON.stringify(value);
      const expireTime = ttl || this.config.defaultTTL || this.DEFAULT_TTL;
      
      await this.client.setEx(cacheKey, expireTime, serialized);
      return true;
    } catch (error) {
      console.error('Redis set error:', error);
      return false;
    }
  }

  async del(prefix: string, key: string): Promise<boolean> {
    if (!this.connected) return false;

    try {
      const cacheKey = this.getCacheKey(prefix, key);
      await this.client.del(cacheKey);
      return true;
    } catch (error) {
      console.error('Redis del error:', error);
      return false;
    }
  }

  async invalidatePattern(pattern: string): Promise<number> {
    if (!this.connected) return 0;

    try {
      const keys = await this.client.keys(`logstream:${pattern}`);
      if (keys.length > 0) {
        return await this.client.del(keys);
      }
      return 0;
    } catch (error) {
      console.error('Redis invalidatePattern error:', error);
      return 0;
    }
  }

  async exists(prefix: string, key: string): Promise<boolean> {
    if (!this.connected) return false;

    try {
      const cacheKey = this.getCacheKey(prefix, key);
      const exists = await this.client.exists(cacheKey);
      return exists === 1;
    } catch (error) {
      console.error('Redis exists error:', error);
      return false;
    }
  }

  async getStats(): Promise<{
    connected: boolean;
    memory: string | null;
    keyspace: string | null;
  }> {
    if (!this.connected) {
      return { connected: false, memory: null, keyspace: null };
    }

    try {
      const info = await this.client.info('memory');
      const keyspace = await this.client.info('keyspace');
      
      return {
        connected: true,
        memory: info,
        keyspace: keyspace
      };
    } catch (error) {
      console.error('Redis getStats error:', error);
      return { connected: false, memory: null, keyspace: null };
    }
  }

  // Specialized methods for LogStream
  async cacheLogQuery<T>(queryHash: string, result: T, ttl: number = 60): Promise<void> {
    await this.set('logs', queryHash, result, ttl);
  }

  async getCachedLogQuery<T>(queryHash: string): Promise<T | null> {
    return await this.get<T>('logs', queryHash);
  }

  async cacheStats<T>(statsType: string, timeRange: string, result: T, ttl: number = 300): Promise<void> {
    const key = `${statsType}:${timeRange}`;
    await this.set('stats', key, result, ttl);
  }

  async getCachedStats<T>(statsType: string, timeRange: string): Promise<T | null> {
    const key = `${statsType}:${timeRange}`;
    return await this.get<T>('stats', key);
  }

  async invalidateLogCache(): Promise<number> {
    return await this.invalidatePattern('logs:*');
  }

  async invalidateStatsCache(): Promise<number> {
    return await this.invalidatePattern('stats:*');
  }
}