import fs from 'fs';
import csv from 'csv-parser';
import axios from 'axios';

interface CsvRow {
  labels: string;
  Time: string;
  Line: string;
  tsNs: string;
  labelTypes: string;
  id: string;
  traceID?: string;
}

interface LogEntry {
  sessionId: string;
  logLine: string;
  appId: string;
  providerId: string;
  type: string;
  deviceId: string;
  ts: string;
}

const API_URL = 'http://localhost:3000/api/logs/ingest';
const BATCH_SIZE = 100;

async function parseAndUploadCsv(filePath: string) {
  console.log('Starting CSV upload process...');
  
  const logs: LogEntry[] = [];
  let processedCount = 0;
  let errorCount = 0;

  return new Promise<void>((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row: CsvRow) => {
        try {
          // Parse the labels JSON
          const labels = JSON.parse(row.labels);
          
          // Create log entry in the format expected by our API
          const logEntry: LogEntry = {
            sessionId: labels.sessionId || 'unknown',
            logLine: row.Line || '',
            appId: labels.appId || 'test-app',
            providerId: labels.providerId || 'unknown',
            type: labels.detected_level || 'info',
            deviceId: labels.deviceId || 'unknown',
            ts: row.Time || Date.now().toString()
          };

          logs.push(logEntry);
          processedCount++;

          // Upload in batches
          if (logs.length >= BATCH_SIZE) {
            uploadBatch([...logs]);
            logs.length = 0; // Clear the array
          }

          if (processedCount % 1000 === 0) {
            console.log(`Processed ${processedCount} rows...`);
          }

        } catch (error) {
          errorCount++;
          console.error(`Error processing row ${processedCount + 1}:`, error);
        }
      })
      .on('end', async () => {
        // Upload any remaining logs
        if (logs.length > 0) {
          await uploadBatch(logs);
        }
        
        console.log(`\nCSV processing complete!`);
        console.log(`Total rows processed: ${processedCount}`);
        console.log(`Errors encountered: ${errorCount}`);
        resolve();
      })
      .on('error', reject);
  });
}

async function uploadBatch(logs: LogEntry[]) {
  try {
    const payload = {
      logs: logs,
      source: 'csv-import',
      deviceId: 'csv-uploader'
    };

    const response = await axios.post(API_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30 second timeout
    });

    if (response.status === 200) {
      console.log(`✓ Uploaded batch of ${logs.length} logs`);
    } else {
      console.error(`✗ Failed to upload batch: ${response.status} ${response.statusText}`);
    }
  } catch (error: any) {
    console.error(`✗ Error uploading batch of ${logs.length} logs:`, error.message || error);
  }
}

// Run the script
const csvFilePath = './test.csv';

console.log('CSV Upload Script');
console.log('================');
console.log(`File: ${csvFilePath}`);
console.log(`API Endpoint: ${API_URL}`);
console.log(`Batch Size: ${BATCH_SIZE}`);
console.log('');

parseAndUploadCsv(csvFilePath)
  .then(() => {
    console.log('Upload completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Upload failed:', error);
    process.exit(1);
  });