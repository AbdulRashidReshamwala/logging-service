import { createClient } from '@clickhouse/client';
import * as dotenv from 'dotenv';

dotenv.config();

async function initDatabase() {
  const client = createClient({
    host: `http://${process.env.CLICKHOUSE_HOST || 'localhost'}:${process.env.CLICKHOUSE_PORT || 8123}`,
    username: process.env.CLICKHOUSE_USERNAME || 'default',
    password: process.env.CLICKHOUSE_PASSWORD || '',
    database: process.env.CLICKHOUSE_DATABASE || 'logs',
  });

  try {
    await client.exec({
      query: `CREATE DATABASE IF NOT EXISTS ${process.env.CLICKHOUSE_DATABASE || 'logs'}`,
    });

    await client.exec({
      query: `USE ${process.env.CLICKHOUSE_DATABASE || 'logs'}`,
    });

    await client.exec({
      query: `
        CREATE TABLE IF NOT EXISTS logs (
          timestamp DateTime64(3),
          request_id String,
          session_id String,
          device_id String,
          source String,
          app_id String,
          provider_id String,
          log_type String,
          log_line String,
          metadata String,
          date Date DEFAULT toDate(timestamp),
          INDEX idx_session_id session_id TYPE bloom_filter(0.01) GRANULARITY 1,
          INDEX idx_device_id device_id TYPE bloom_filter(0.01) GRANULARITY 1,
          INDEX idx_app_id app_id TYPE bloom_filter(0.01) GRANULARITY 1,
          INDEX idx_log_type log_type TYPE set(100) GRANULARITY 1,
          INDEX idx_log_line log_line TYPE tokenbf_v1(32768, 3, 0) GRANULARITY 1
        )
        ENGINE = MergeTree()
        PARTITION BY toYYYYMM(date)
        ORDER BY (date, timestamp, session_id)
        TTL date + INTERVAL 30 DAY
        SETTINGS index_granularity = 8192
      `,
    });

    await client.exec({
      query: `
        CREATE MATERIALIZED VIEW IF NOT EXISTS logs_stats_mv
        ENGINE = SummingMergeTree()
        PARTITION BY toYYYYMM(date)
        ORDER BY (date, source, log_type)
        AS SELECT
          toDate(timestamp) as date,
          source,
          log_type,
          count() as count,
          uniqExact(session_id) as unique_sessions,
          uniqExact(device_id) as unique_devices
        FROM logs
        GROUP BY date, source, log_type
      `,
    });

    await client.exec({
      query: `
        CREATE TABLE IF NOT EXISTS logs_buffer AS logs
        ENGINE = Buffer(${process.env.CLICKHOUSE_DATABASE || 'logs'}, logs, 16, 10, 100, 10000, 1000000, 10000000, 100000000)
      `,
    });

    console.log('Database initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  } finally {
    await client.close();
  }
}

initDatabase();