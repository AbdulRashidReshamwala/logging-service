export interface LogEntry {
  ts: string;
  sessionId: string;
  logLine: string;
  appId?: string;
  providerId?: string;
  type: string;
  deviceId?: string;
}

export interface LogRequest {
  logs: LogEntry[];
  source?: string;
  deviceId?: string;
}

export interface ProcessedLog {
  timestamp: string;
  request_id: string;
  session_id: string;
  device_id: string;
  source: string;
  app_id: string;
  provider_id: string;
  log_type: string;
  log_line: string;
  metadata: string;
}