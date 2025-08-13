import fs from 'fs';
import csv from 'csv-parser';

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

const API_URL = "https://logstream-backend.reclaimprotocol.org/api/logs/ingest";
const BATCH_SIZE = 100;

async function parseAndUploadCsv(filePath: string) {
  console.log("Starting CSV upload process...");

  const logs: LogEntry[] = [];
  let processedCount = 0;
  let errorCount = 0;

  return new Promise<void>((resolve, reject) => {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row: CsvRow) => {
        try {
          // Handle the case where labels might be a string or already parsed
          let labels: any = {};

          if (typeof row.labels === "string") {
            // Try to parse if it's a JSON string
            try {
              labels = JSON.parse(row.labels);
            } catch {
              // If parse fails, use default values
              labels = {};
            }
          } else if (row.labels && typeof row.labels === "object") {
            labels = row.labels;
          }

          // Create log entry in the format expected by our API
          const logEntry: LogEntry = {
            sessionId: labels.sessionId || "unknown",
            logLine: row.Line || "",
            appId: labels.appId || "test-app",
            providerId: labels.providerId || "test-provider",
            type: labels.detected_level || labels.level || "info",
            deviceId: labels.deviceId || "test-device",
            ts: row.tsNs
              ? Math.floor(parseInt(row.tsNs) / 1000000).toString()
              : Date.now().toString(),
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
      .on("end", async () => {
        // Upload any remaining logs
        if (logs.length > 0) {
          await uploadBatch(logs);
        }

        console.log(`\nCSV processing complete!`);
        console.log(`Total rows processed: ${processedCount}`);
        console.log(`Errors encountered: ${errorCount}`);
        resolve();
      })
      .on("error", reject);
  });
}

async function uploadBatch(logs: LogEntry[]) {
  try {
    const payload = {
      logs: logs,
      source: "csv-import",
      deviceId: "csv-uploader",
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (response.ok) {
      console.log(`✓ Uploaded batch of ${logs.length} logs`);
    } else {
      console.error(
        `✗ Failed to upload batch: ${response.status} ${response.statusText}`
      );
    }
    console.log(await response.json());
  } catch (error: any) {
    console.error(
      `✗ Error uploading batch of ${logs.length} logs:`,
      error.message || error
    );
  }
}

// Run the script
const csvFilePath = "./test_data.csv";

console.log("CSV Upload Script");
console.log("================");
console.log(`File: ${csvFilePath}`);
console.log(`API Endpoint: ${API_URL}`);
console.log(`Batch Size: ${BATCH_SIZE}`);
console.log("");

parseAndUploadCsv(csvFilePath)
  .then(() => {
    console.log("Upload completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Upload failed:", error);
    process.exit(1);
  });