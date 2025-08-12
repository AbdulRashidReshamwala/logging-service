import axios from 'axios';
import { randomBytes } from 'crypto';

interface LogEntry {
  sessionId: string;
  logLine: string;
  appId: string;
  providerId: string;
  type: string;
  deviceId: string;
  ts: string;
}

// Configuration for mock data generation
const CONFIG = {
  TOTAL_SESSIONS: 1000,        // Number of unique sessions
  LOGS_PER_SESSION: 50,        // Average logs per session (will vary)
  BATCH_SIZE: 500,             // Logs per API request
  API_URL: 'http://localhost:3000/api/logs/ingest',
  
  // Time range for logs (last 7 days)
  START_TIME: Date.now() - (7 * 24 * 60 * 60 * 1000),
  END_TIME: Date.now(),
};

// Realistic data templates
const LOG_TEMPLATES = {
  error: [
    'Database connection failed: Connection timeout after {timeout}ms. Pool: {pool_size}/{max_pool}. Query: {query}',
    'Authentication failed for user {user_id}. Reason: {reason}. IP: {ip}. Attempts: {attempts}',
    'API rate limit exceeded for endpoint {endpoint}. Current: {current_rate}/s. Limit: {rate_limit}/s. Window: {window}s',
    'Payment processing failed. Transaction ID: {tx_id}. Error: {error_code}. Amount: ${amount}. Gateway: {gateway}',
    'Memory allocation failed. Requested: {requested}MB. Available: {available}MB. Process: {process_id}',
    'File upload failed. Size: {size}MB. Type: {file_type}. User: {user_id}. Reason: {reason}',
    'Cache miss for key: {cache_key}. TTL: {ttl}s. Size: {size}KB. Hit ratio: {hit_ratio}%',
    'Queue processing error. Queue: {queue_name}. Message: {message_id}. Retry: {retry_count}/3. Error: {error}',
  ],
  warning: [
    'High memory usage detected: {memory_usage}% ({used_memory}GB/{total_memory}GB). Process: {process_name}',
    'Slow query detected: {query_time}ms. Query: {query}. Table: {table_name}. Rows: {row_count}',
    'API response time degraded: {response_time}ms for {endpoint}. P95: {p95}ms. Threshold: {threshold}ms',
    'Disk space low: {free_space}GB remaining ({usage_percent}% used) on {mount_point}',
    'Connection pool utilization high: {used_connections}/{max_connections} ({utilization}%)',
    'Cache eviction rate high: {evictions}/min. Hit ratio dropped to {hit_ratio}%. Size: {cache_size}MB',
    'Background job taking longer than expected: {job_name}. Duration: {duration}min. Expected: {expected}min',
  ],
  info: [
    'User session started. User: {user_id}. Session: {session_id}. IP: {ip_address}. User-Agent: {user_agent}',
    'Request processed successfully: {method} {endpoint}. Response: {status_code}. Duration: {duration}ms',
    'Background job completed: {job_name}. Records processed: {record_count}. Duration: {duration}s',
    'Cache warmed up: {cache_name}. Keys loaded: {key_count}. Size: {cache_size}MB. Time: {load_time}ms',
    'Database migration applied: {migration_name}. Version: {version}. Duration: {duration}s',
    'Feature flag updated: {flag_name}={flag_value}. Environment: {environment}. User: {admin_user}',
    'Health check passed: {service_name}. Response time: {response_time}ms. Status: healthy',
    'Scheduled task executed: {task_name}. Next run: {next_run}. Success: true',
  ],
  debug: [
    'Function called: {function_name}({params}). Thread: {thread_id}. Stack depth: {stack_depth}',
    'Variable state: {variable_name}={variable_value}. Type: {variable_type}. Scope: {scope}',
    'SQL query executed: {query}. Params: {params}. Duration: {duration}ms. Rows affected: {rows}',
    'HTTP request: {method} {url}. Headers: {headers}. Body size: {body_size}B',
    'Configuration loaded: {config_file}. Environment: {env}. Override count: {overrides}',
    'Memory allocation: {size}KB for {object_type}. Total heap: {heap_size}MB. GC pressure: {gc_pressure}%',
    'Network packet: {packet_type}. Size: {packet_size}B. Source: {source_ip}. Destination: {dest_ip}',
  ],
  success: [
    'Payment processed successfully. Amount: ${amount}. Transaction: {tx_id}. Method: {payment_method}. Fee: ${fee}',
    'User verification completed. User: {user_id}. Method: {verification_method}. Documents: {doc_count}',
    'Data backup completed. Size: {backup_size}GB. Duration: {duration}min. Location: {backup_location}',
    'Email sent successfully. To: {recipient}. Template: {template_name}. Delivery time: {delivery_time}ms',
    'File processed successfully. File: {filename}. Size: {file_size}MB. Processing time: {process_time}s',
    'Integration sync completed. Service: {service_name}. Records synced: {sync_count}. Duration: {duration}s',
    'Security scan passed. Target: {target}. Vulnerabilities found: 0. Scan time: {scan_time}s',
  ]
};

const APP_IDS = [
  'web-dashboard', 'mobile-app-ios', 'mobile-app-android', 'api-gateway', 
  'user-service', 'payment-service', 'notification-service', 'analytics-service',
  'auth-service', 'file-service', 'admin-panel', 'background-worker'
];

const PROVIDER_IDS = [
  'auth-provider', 'payment-gateway', 'email-service', 'sms-gateway',
  'storage-service', 'cdn-provider', 'database-cluster', 'cache-cluster',
  'search-engine', 'monitoring-service', 'backup-service', 'cdn-edge'
];

const DEVICE_TYPES = ['web-browser', 'iphone', 'android', 'server', 'worker', 'cron'];

// Utility functions for generating realistic data
const randomChoice = <T>(array: T[]): T => array[Math.floor(Math.random() * array.length)];

const randomInt = (min: number, max: number): number => 
  Math.floor(Math.random() * (max - min + 1)) + min;

const randomFloat = (min: number, max: number, decimals: number = 2): number =>
  parseFloat((Math.random() * (max - min) + min).toFixed(decimals));

const generateSessionId = (): string => randomBytes(6).toString('hex');

const generateUserId = (): string => `user_${randomInt(1000, 99999)}`;

const generateIP = (): string => 
  `${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}.${randomInt(1, 255)}`;

const generateLargeLogLine = (template: string): string => {
  const placeholders = template.match(/\{[^}]+\}/g) || [];
  let logLine = template;
  
  placeholders.forEach(placeholder => {
    const key = placeholder.slice(1, -1);
    let value: string;
    
    switch (key) {
      case 'timeout':
        value = randomInt(5000, 30000).toString();
        break;
      case 'pool_size':
        value = randomInt(5, 50).toString();
        break;
      case 'max_pool':
        value = randomInt(50, 100).toString();
        break;
      case 'query':
        value = `SELECT * FROM users u JOIN orders o ON u.id = o.user_id WHERE u.status = 'active' AND o.created_at > '2024-01-01' ORDER BY o.created_at DESC LIMIT ${randomInt(10, 1000)}`;
        break;
      case 'user_id':
        value = generateUserId();
        break;
      case 'reason':
        value = randomChoice(['invalid_password', 'account_locked', 'token_expired', 'invalid_2fa']);
        break;
      case 'ip':
      case 'ip_address':
      case 'source_ip':
      case 'dest_ip':
        value = generateIP();
        break;
      case 'attempts':
        value = randomInt(1, 5).toString();
        break;
      case 'endpoint':
        value = randomChoice(['/api/v1/users', '/api/v1/orders', '/api/v1/payments', '/api/v1/auth']);
        break;
      case 'current_rate':
        value = randomInt(100, 1000).toString();
        break;
      case 'rate_limit':
        value = randomInt(50, 100).toString();
        break;
      case 'window':
        value = randomInt(60, 300).toString();
        break;
      case 'tx_id':
        value = `tx_${randomBytes(8).toString('hex')}`;
        break;
      case 'error_code':
        value = randomChoice(['INSUFFICIENT_FUNDS', 'INVALID_CARD', 'GATEWAY_TIMEOUT', 'FRAUD_DETECTED']);
        break;
      case 'amount':
        value = randomFloat(10, 5000, 2).toString();
        break;
      case 'gateway':
        value = randomChoice(['stripe', 'paypal', 'square', 'razorpay']);
        break;
      case 'memory_usage':
        value = randomInt(70, 95).toString();
        break;
      case 'used_memory':
        value = randomFloat(4, 32, 1).toString();
        break;
      case 'total_memory':
        value = randomFloat(8, 64, 1).toString();
        break;
      case 'response_time':
      case 'duration':
      case 'query_time':
        value = randomInt(100, 5000).toString();
        break;
      case 'session_id':
        value = generateSessionId();
        break;
      case 'user_agent':
        value = randomChoice([
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'LogStream-Mobile/1.2.3 (iOS 17.0; iPhone14,2)',
          'LogStream-Android/1.2.3 (Android 13; SM-G991B)'
        ]);
        break;
      default:
        value = randomChoice(['value1', 'value2', 'value3', `${key}_${randomInt(1, 100)}`]);
    }
    
    logLine = logLine.replace(placeholder, value);
  });
  
  // Add some additional context to make logs more realistic and larger
  const additionalContext = [
    `TraceId: ${randomBytes(16).toString('hex')}`,
    `SpanId: ${randomBytes(8).toString('hex')}`,
    `ThreadId: ${randomInt(1, 100)}`,
    `RequestId: ${randomBytes(12).toString('hex')}`,
  ].join(' | ');
  
  return `${logLine} | ${additionalContext}`;
};

const generateLogsForSession = (sessionId: string, logCount: number): LogEntry[] => {
  const logs: LogEntry[] = [];
  const appId = randomChoice(APP_IDS);
  const providerId = randomChoice(PROVIDER_IDS);
  const deviceId = randomChoice(DEVICE_TYPES);
  
  const sessionStartTime = randomInt(CONFIG.START_TIME, CONFIG.END_TIME - (60 * 60 * 1000));
  
  for (let i = 0; i < logCount; i++) {
    const logType = randomChoice(['error', 'warning', 'info', 'debug', 'success']);
    const template = randomChoice(LOG_TEMPLATES[logType as keyof typeof LOG_TEMPLATES]);
    const logLine = generateLargeLogLine(template);
    
    // Spread logs over session duration (up to 1 hour)
    const timestamp = sessionStartTime + (i * randomInt(1000, 10000));
    
    logs.push({
      sessionId,
      logLine,
      appId,
      providerId,
      type: logType,
      deviceId,
      ts: timestamp.toString()
    });
  }
  
  return logs;
};

const uploadBatch = async (logs: LogEntry[], batchIndex: number): Promise<boolean> => {
  try {
    const response = await axios.post(CONFIG.API_URL, {
      logs,
      source: 'mock-data-generator',
      deviceId: 'stress-test-generator'
    }, {
      timeout: 30000,
      headers: { 'Content-Type': 'application/json' }
    });
    
    if (response.status === 200) {
      console.log(`✅ Batch ${batchIndex}: Uploaded ${logs.length} logs (${Math.round(JSON.stringify(logs).length / 1024)}KB)`);
      return true;
    } else {
      console.error(`❌ Batch ${batchIndex}: Failed with status ${response.status}`);
      return false;
    }
  } catch (error: any) {
    console.error(`❌ Batch ${batchIndex}: Error -`, error.message);
    return false;
  }
};

const generateAndUploadMockData = async () => {
  console.log('🚀 LogStream Mock Data Generator');
  console.log('================================');
  console.log(`📊 Configuration:`);
  console.log(`   • Sessions: ${CONFIG.TOTAL_SESSIONS.toLocaleString()}`);
  console.log(`   • Logs per session: ~${CONFIG.LOGS_PER_SESSION}`);
  console.log(`   • Total logs: ~${(CONFIG.TOTAL_SESSIONS * CONFIG.LOGS_PER_SESSION).toLocaleString()}`);
  console.log(`   • Batch size: ${CONFIG.BATCH_SIZE}`);
  console.log(`   • API endpoint: ${CONFIG.API_URL}`);
  console.log('');

  const startTime = Date.now();
  let totalLogs = 0;
  let totalBatches = 0;
  let successfulBatches = 0;
  
  let currentBatch: LogEntry[] = [];
  let batchIndex = 1;

  for (let sessionIndex = 0; sessionIndex < CONFIG.TOTAL_SESSIONS; sessionIndex++) {
    const sessionId = generateSessionId();
    const logCount = randomInt(
      Math.floor(CONFIG.LOGS_PER_SESSION * 0.5), 
      Math.floor(CONFIG.LOGS_PER_SESSION * 1.5)
    );
    
    const sessionLogs = generateLogsForSession(sessionId, logCount);
    currentBatch.push(...sessionLogs);
    totalLogs += sessionLogs.length;
    
    // Upload batch when it reaches the batch size
    if (currentBatch.length >= CONFIG.BATCH_SIZE) {
      const success = await uploadBatch(currentBatch.slice(0, CONFIG.BATCH_SIZE), batchIndex);
      if (success) successfulBatches++;
      totalBatches++;
      
      currentBatch = currentBatch.slice(CONFIG.BATCH_SIZE);
      batchIndex++;
      
      // Small delay to avoid overwhelming the server
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Progress indicator
    if (sessionIndex % 100 === 0) {
      const progress = ((sessionIndex / CONFIG.TOTAL_SESSIONS) * 100).toFixed(1);
      console.log(`📈 Progress: ${progress}% (${sessionIndex}/${CONFIG.TOTAL_SESSIONS} sessions, ${totalLogs.toLocaleString()} logs)`);
    }
  }
  
  // Upload remaining logs in the last batch
  if (currentBatch.length > 0) {
    const success = await uploadBatch(currentBatch, batchIndex);
    if (success) successfulBatches++;
    totalBatches++;
  }
  
  const endTime = Date.now();
  const duration = Math.round((endTime - startTime) / 1000);
  
  console.log('');
  console.log('🎉 Mock Data Generation Complete!');
  console.log('================================');
  console.log(`📊 Summary:`);
  console.log(`   • Total logs generated: ${totalLogs.toLocaleString()}`);
  console.log(`   • Total batches: ${totalBatches}`);
  console.log(`   • Successful batches: ${successfulBatches}/${totalBatches} (${Math.round((successfulBatches/totalBatches)*100)}%)`);
  console.log(`   • Duration: ${duration} seconds`);
  console.log(`   • Rate: ${Math.round(totalLogs/duration).toLocaleString()} logs/sec`);
  console.log(`   • Average log size: ~${Math.round(JSON.stringify(currentBatch[0] || {}).length)} bytes`);
  console.log('');
  
  if (successfulBatches < totalBatches) {
    console.log('⚠️  Some batches failed. Check server logs and try again.');
  } else {
    console.log('✅ All data uploaded successfully! Ready for testing.');
  }
};

// Run the generator
generateAndUploadMockData().catch(console.error);