import { Router, Response } from 'express';
import { RequestWithId } from '../utils/middleware';
import { AuthenticatedRequest, optionalAuth, requireAuth } from '../utils/auth-middleware';
import { LogRequest, ProcessedLog } from '../types';
import { ClickHouseService } from '../services/clickhouse';

export function createLogsRouter(clickhouse: ClickHouseService): Router {
  const router = Router();

  router.post('/ingest', async (req: RequestWithId, res: Response): Promise<Response | void> => {
    const startTime = Date.now();
    const requestId = req.requestId!;

    try {
      const { logs, source = 'rn-app', deviceId = 'unknown' }: LogRequest = req.body;

      if (!logs || !Array.isArray(logs)) {
        return res.status(400).json({
          message: 'Logs field is missing or invalid',
          requestId
        });
      }

      console.log(
        `[${Date.now() - startTime}ms] [Request ID: ${requestId}] Total logs received: ${logs.length}`
      );

      const sessionGroups: Record<string, ProcessedLog[]> = {};



      logs.forEach((logEntry) => {
        if (!sessionGroups[logEntry.sessionId]) {
          sessionGroups[logEntry.sessionId] = [];
        }

        let timestamp: Date;

        try {
          let tsValue: number;

          // Handle different timestamp formats
          if (typeof logEntry.ts === 'string') {
            // Try parsing as integer first
            tsValue = parseInt(logEntry.ts);
            if (isNaN(tsValue)) {
              // If not a number, try parsing as ISO string
              timestamp = new Date(logEntry.ts);
              if (isNaN(timestamp.getTime())) {
                throw new Error('Invalid timestamp format');
              }
            } else {
              // Check if it's nanoseconds (18+ digits) and convert to milliseconds
              if (tsValue > 9999999999999999) { // 16 digits = max milliseconds
                tsValue = Math.floor(tsValue / 1000000); // Convert nanoseconds to milliseconds
              }

              // Valid integer timestamp
              timestamp = new Date(tsValue);
              if (isNaN(timestamp.getTime())) {
                throw new Error('Invalid timestamp value');
              }
            }
          } else if (typeof logEntry.ts === 'number') {
            // Direct number timestamp - check if it's nanoseconds
            if (logEntry.ts > 9999999999999999) { // 16 digits = max milliseconds
              tsValue = Math.floor(logEntry.ts / 1000000); // Convert nanoseconds to milliseconds
            } else {
              tsValue = logEntry.ts;
            }

            timestamp = new Date(tsValue);
            if (isNaN(timestamp.getTime())) {
              throw new Error('Invalid timestamp value');
            }
          } else {
            throw new Error('Timestamp is not a string or number');
          }
        } catch (error) {
          console.warn(`[Request ID: ${requestId}] Invalid timestamp for log entry: ${logEntry.ts}, using current time. Error: ${error}`);
          timestamp = new Date();
        }

        const processedLog: ProcessedLog = {
          timestamp: timestamp.toISOString().replace('T', ' ').replace('Z', ''),
          request_id: requestId,
          session_id: logEntry.sessionId,
          device_id: logEntry.deviceId || deviceId,
          source: source,
          app_id: logEntry.appId || '',
          provider_id: logEntry.providerId || '',
          log_type: logEntry.type,
          log_line: logEntry.logLine,
          metadata: JSON.stringify({
            appId: logEntry.appId,
            providerId: logEntry.providerId,
            originalDeviceId: logEntry.deviceId,
            originalTimestamp: logEntry.ts,
            timestampType: typeof logEntry.ts,
          }),
        };

        sessionGroups[logEntry.sessionId].push(processedLog);
      });

      const allProcessedLogs = Object.values(sessionGroups).flat();
      await clickhouse.addLogs(allProcessedLogs);

      console.log(
        `[${Date.now() - startTime}ms] [Request ID: ${requestId}] Successfully processed ${allProcessedLogs.length
        } logs from ${Object.keys(sessionGroups).length} sessions`
      );

      res.status(200).json({
        success: true,
        requestId,
        logsProcessed: allProcessedLogs.length,
        sessions: Object.keys(sessionGroups).length,
        processingTime: Date.now() - startTime,
      });
    } catch (error) {
      console.error(`[Request ID: ${requestId}] Error processing logs:`, error);
      res.status(500).json({
        error: 'Failed to process logs',
        requestId,
        message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
      });
    }
  });

  router.get('/query', optionalAuth, requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        sessionId,
        deviceId,
        source,
        logType,
        appId,
        providerId,
        startTime,
        endTime,
        logLine,
        limit = 100,
        offset = 0,
        includeCount = 'false'
      } = req.query;

      let whereConditions: string[] = [];

      if (sessionId) whereConditions.push(`session_id = '${sessionId}'`);
      if (deviceId) whereConditions.push(`device_id = '${deviceId}'`);
      if (source) whereConditions.push(`source = '${source}'`);
      if (logType) whereConditions.push(`log_type = '${logType}'`);
      if (appId) whereConditions.push(`app_id = '${appId}'`);
      if (providerId) whereConditions.push(`provider_id = '${providerId}'`);
      if (startTime) {
        const formattedStartTime = new Date(startTime as string).toISOString().replace('T', ' ').replace('Z', '');
        whereConditions.push(`timestamp >= '${formattedStartTime}'`);
      }
      if (endTime) {
        const formattedEndTime = new Date(endTime as string).toISOString().replace('T', ' ').replace('Z', '');
        whereConditions.push(`timestamp <= '${formattedEndTime}'`);
      }
      if (logLine) {
        // Use LIKE for partial matching, escape single quotes for safety
        const escapedLogLine = (logLine as string).replace(/'/g, "''");
        whereConditions.push(`log_line LIKE '%${escapedLogLine}%'`);
      }

      const whereClause = whereConditions.length > 0
        ? `WHERE ${whereConditions.join(' AND ')}`
        : '';

      // Optimize limit for performance (max 1000 per request)
      const safeLimit = Math.min(parseInt(limit as string), 1000);
      const safeOffset = Math.max(parseInt(offset as string), 0);

      // Main query with optimized pagination
      const query = `
        SELECT 
          timestamp,
          request_id,
          session_id,
          device_id,
          source,
          app_id,
          provider_id,
          log_type,
          log_line,
          metadata
        FROM logs
        ${whereClause}
        ORDER BY timestamp DESC
        LIMIT ${safeLimit}
        OFFSET ${safeOffset}
      `;

      let totalCount: number | undefined;

      // Only get total count if explicitly requested (expensive operation)
      if (includeCount === 'true') {
        const countQuery = `
          SELECT count(*) as total
          FROM logs
          ${whereClause}
        `;
        const countResult = await clickhouse.query(countQuery);
        totalCount = countResult[0]?.total || 0;
      }

      const results = await clickhouse.query(query);

      const response: any = {
        success: true,
        data: results,
        count: results.length,
        limit: safeLimit,
        offset: safeOffset,
        requestId: req.requestId,
      };

      if (totalCount !== undefined) {
        response.totalCount = totalCount;
        response.hasMore = (safeOffset + results.length) < totalCount;
        response.totalPages = Math.ceil(totalCount / safeLimit);
        response.currentPage = Math.floor(safeOffset / safeLimit) + 1;
      }

      res.json(response);
    } catch (error) {
      console.error('Error querying logs:', error);
      res.status(500).json({
        error: 'Failed to query logs',
        requestId: req.requestId,
        message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
      });
    }
  });

  router.get('/stats', optionalAuth, requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { startDate, endDate } = req.query;

      let whereClause = '';
      if (startDate || endDate) {
        const conditions = [];
        if (startDate) {
          const formattedStartDate = new Date(startDate as string).toISOString().replace('T', ' ').replace('Z', '');
          conditions.push(`timestamp >= '${formattedStartDate}'`);
        }
        if (endDate) {
          const formattedEndDate = new Date(endDate as string).toISOString().replace('T', ' ').replace('Z', '');
          conditions.push(`timestamp <= '${formattedEndDate}'`);
        }
        whereClause = `WHERE ${conditions.join(' AND ')}`;
      }

      // Get basic stats from the main logs table
      const statsQuery = `
        SELECT 
          toDate(timestamp) as date,
          source,
          log_type,
          count(*) as total_logs,
          uniq(session_id) as unique_sessions,
          uniq(device_id) as unique_devices
        FROM logs
        ${whereClause}
        GROUP BY date, source, log_type
        ORDER BY date DESC, total_logs DESC
      `;

      const results = await clickhouse.query(statsQuery);

      res.json({
        success: true,
        data: results,
        requestId: req.requestId,
      });
    } catch (error) {
      console.error('Error getting stats:', error);
      res.status(500).json({
        error: 'Failed to get stats',
        requestId: req.requestId,
        message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
      });
    }
  });

  router.get('/download', optionalAuth, requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const {
        sessionId,
        deviceId,
        source,
        logType,
        appId,
        providerId,
        startTime,
        endTime,
        logLine,
        format = 'txt',
        limit = 10000 // Higher limit for downloads
      } = req.query;

      let whereConditions: string[] = [];

      if (sessionId) whereConditions.push(`session_id = '${sessionId}'`);
      if (deviceId) whereConditions.push(`device_id = '${deviceId}'`);
      if (source) whereConditions.push(`source = '${source}'`);
      if (logType) whereConditions.push(`log_type = '${logType}'`);
      if (appId) whereConditions.push(`app_id = '${appId}'`);
      if (providerId) whereConditions.push(`provider_id = '${providerId}'`);
      if (startTime) {
        const formattedStartTime = new Date(startTime as string).toISOString().replace('T', ' ').replace('Z', '');
        whereConditions.push(`timestamp >= '${formattedStartTime}'`);
      }
      if (endTime) {
        const formattedEndTime = new Date(endTime as string).toISOString().replace('T', ' ').replace('Z', '');
        whereConditions.push(`timestamp <= '${formattedEndTime}'`);
      }
      if (logLine) {
        const escapedLogLine = (logLine as string).replace(/'/g, "''");
        whereConditions.push(`log_line LIKE '%${escapedLogLine}%'`);
      }

      const whereClause = whereConditions.length > 0
        ? `WHERE ${whereConditions.join(' AND ')}`
        : '';

      // Limit downloads to prevent abuse
      const safeLimit = Math.min(parseInt(limit as string), 50000);

      const query = `
        SELECT 
          timestamp,
          session_id,
          device_id,
          source,
          app_id,
          provider_id,
          log_type,
          log_line
        FROM logs
        ${whereClause}
        ORDER BY timestamp DESC
        LIMIT ${safeLimit}
      `;

      const results = await clickhouse.query(query);

      if (format === 'json') {
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="logs-${Date.now()}.json"`);
        res.json(results);
      } else {
        // Default TXT format
        const txtContent = results.map((log: any) => {
          const timestamp = new Date(log.timestamp).toISOString();
          return `[${timestamp}] ${log.log_type?.toUpperCase()} [${log.session_id?.substring(0, 8)}] [${log.app_id || 'N/A'}:${log.provider_id || 'N/A'}] ${log.log_line}`;
        }).join('\n');

        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="logs-${Date.now()}.txt"`);
        res.send(txtContent);
      }

    } catch (error) {
      console.error('Error downloading logs:', error);
      res.status(500).json({
        error: 'Failed to download logs',
        requestId: req.requestId,
        message: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined,
      });
    }
  });

  return router;
}
