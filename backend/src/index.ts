import express from 'express';
import cors from 'cors';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import * as dotenv from 'dotenv';
import { ClickHouseService } from './services/clickhouse';
import { createLogsRouter } from './api/logs';
import { requestIdMiddleware, errorHandler } from './utils/middleware';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const clickhouse = new ClickHouseService({
  host: process.env.CLICKHOUSE_HOST || 'localhost',
  port: process.env.CLICKHOUSE_PORT || '8123',
  database: process.env.CLICKHOUSE_DATABASE || 'logs',
  username: process.env.CLICKHOUSE_USERNAME || 'default',
  password: process.env.CLICKHOUSE_PASSWORD || '',
  batchSize: parseInt(process.env.BATCH_SIZE || '1000'),
  flushInterval: parseInt(process.env.FLUSH_INTERVAL_MS || '5000'),
  maxBatchAge: parseInt(process.env.MAX_BATCH_AGE_MS || '10000'),
});

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000'),
  max: parseInt(process.env.RATE_LIMIT_MAX || '1000'),
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(cors());
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(requestIdMiddleware);
app.use('/api/logs', limiter);

app.use('/api/logs', createLogsRouter(clickhouse));

app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`🚀 LogStream running on port ${PORT}`);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(async () => {
    await clickhouse.close();
    console.log('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(async () => {
    await clickhouse.close();
    console.log('HTTP server closed');
    process.exit(0);
  });
});