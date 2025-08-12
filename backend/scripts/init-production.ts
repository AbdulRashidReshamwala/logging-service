import { ClickHouseService } from '../src/services/clickhouse';
import dotenv from 'dotenv';

// Load production environment variables
dotenv.config({ path: '.env.production' });

async function initializeProduction() {
  console.log('🔧 Initializing production ClickHouse database...');
  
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

  try {
    // Test connection
    console.log('🔍 Testing ClickHouse connection...');
    const result = await clickhouse.query('SELECT 1 as test');
    console.log('✅ ClickHouse connection successful:', result);

    // Initialize tables
    console.log('📊 Creating logs table...');
    await clickhouse.initializeTables();
    console.log('✅ Production database initialized successfully!');

    // Test with a sample log entry
    console.log('🧪 Testing log insertion...');
    await clickhouse.addLogs([{
      timestamp: new Date().toISOString().replace('T', ' ').replace('Z', ''),
      request_id: 'init-test',
      session_id: 'init-session',
      device_id: 'init-device',
      source: 'production-init',
      app_id: 'logstream',
      provider_id: 'system',
      log_type: 'info',
      log_line: 'Production database initialization completed successfully',
      metadata: '{"init": true, "environment": "production"}'
    }]);
    console.log('✅ Test log insertion successful!');

  } catch (error) {
    console.error('❌ Production initialization failed:', error);
    process.exit(1);
  }

  process.exit(0);
}

initializeProduction();