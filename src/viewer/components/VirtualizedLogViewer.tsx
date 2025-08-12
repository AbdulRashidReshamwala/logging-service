import React, { memo, useMemo, useCallback, useState, useRef, useEffect } from 'react';
import { VariableSizeList as List } from 'react-window';
import { Log } from '../api';

interface LogRowProps {
  index: number;
  style: any;
  data: {
    logs: Log[];
    getLogTypeColor: (type: string) => string;
    getLogTypeIcon: (type: string) => React.ReactNode;
    formatTimestamp: (timestamp: string) => string;
    expandedRows: Set<number>;
    toggleRow: (index: number) => void;
  };
}

const LogRow = memo<LogRowProps>(({ index, style, data }) => {
  const { logs, getLogTypeColor, getLogTypeIcon, formatTimestamp, expandedRows, toggleRow } = data;
  const log = logs[index];

  if (!log) {
    return <div style={style} />;
  }

  const isExpanded = expandedRows.has(index);

  return (
    <div style={style} className="text-xs">
      {/* Main row */}
      <div className="px-2 py-1.5 hover:bg-gray-50 dark:hover:bg-grafana-darker/30 transition-colors border-b border-gray-100 dark:border-grafana-border/50 min-h-0">
        <div className="grid items-start" style={{ gridTemplateColumns: '140px 80px 80px 100px 1fr 30px', gap: '8px' }}>
          {/* Timestamp */}
          <div className="whitespace-nowrap font-mono text-gray-600 dark:text-grafana-text-secondary text-xs pt-0.5">
            {formatTimestamp(log.timestamp).replace(',', '')}
          </div>
          
          {/* Log Type */}
          <div className="whitespace-nowrap pt-0.5">
            <div className={`inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded text-xs font-medium ${getLogTypeColor(log.log_type)}`}>
              {getLogTypeIcon(log.log_type)}
              <span className="uppercase text-xs">{log.log_type}</span>
            </div>
          </div>
          
          {/* Session ID */}
          <div className="whitespace-nowrap pt-0.5">
            <code className="bg-gray-100 dark:bg-grafana-darker px-1.5 py-0.5 rounded text-xs text-gray-700 dark:text-grafana-text font-mono">
              {log.session_id?.substring(0, 6)}
            </code>
          </div>
          
          {/* Source */}
          <div className="whitespace-nowrap text-gray-600 dark:text-grafana-text-secondary truncate text-xs pt-0.5">
            {log.source}
          </div>
          
          {/* Log Line */}
          <div className="font-mono text-xs leading-tight text-gray-900 dark:text-grafana-text min-h-0">
            <div className="break-words whitespace-pre-wrap hyphens-auto overflow-wrap-anywhere">
              {log.log_line}
            </div>
          </div>
          
          {/* Expand button */}
          <div className="whitespace-nowrap text-right pt-0.5">
            <button
              onClick={() => toggleRow(index)}
              className="text-grafana-accent hover:text-opacity-80 transition-colors p-0.5"
            >
              <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="px-3 py-2.5 bg-gray-50 dark:bg-grafana-darker border-l-2 border-grafana-accent">
          <div className="space-y-2.5 text-xs">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">Request ID</span>
                <p className="text-gray-900 dark:text-grafana-text font-mono mt-0.5 break-all text-xs">{log.request_id}</p>
              </div>
              <div>
                <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">Device ID</span>
                <p className="text-gray-900 dark:text-grafana-text mt-0.5 text-xs">{log.device_id}</p>
              </div>
              <div>
                <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">App ID</span>
                <p className="text-gray-900 dark:text-grafana-text mt-0.5 text-xs">{log.app_id || 'N/A'}</p>
              </div>
              <div>
                <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">Provider ID</span>
                <p className="text-gray-900 dark:text-grafana-text mt-0.5 text-xs">{log.provider_id || 'N/A'}</p>
              </div>
            </div>
            
            <div>
              <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">Full Message</span>
              <pre className="mt-0.5 text-gray-900 dark:text-grafana-text bg-white dark:bg-grafana-panel p-2 rounded border dark:border-grafana-border font-mono text-xs leading-snug overflow-x-auto">
{log.log_line}
              </pre>
            </div>
            
            {log.metadata && log.metadata !== '{}' && (
              <div>
                <span className="font-semibold text-gray-700 dark:text-grafana-text-secondary uppercase tracking-wide text-xs">Metadata</span>
                <pre className="mt-0.5 text-gray-900 dark:text-grafana-text bg-white dark:bg-grafana-panel p-2 rounded border dark:border-grafana-border font-mono text-xs leading-snug overflow-x-auto">
{JSON.stringify(JSON.parse(log.metadata), null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

LogRow.displayName = 'LogRow';

interface VirtualizedLogViewerProps {
  logs: Log[];
  height?: number;
}

export const VirtualizedLogViewer: React.FC<VirtualizedLogViewerProps> = ({
  logs,
  height = 600
}) => {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const listRef = useRef<any>(null);

  const toggleRow = useCallback((index: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedRows(newExpanded);
  }, [expandedRows]);

  // Reset item size cache when expanded rows change
  useEffect(() => {
    if (listRef.current) {
      listRef.current.resetAfterIndex(0);
    }
  }, [expandedRows]);

  const getLogTypeColor = useCallback((type: string): string => {
    switch (type.toLowerCase()) {
      case 'error':
        return 'text-grafana-error bg-red-900/20 border-grafana-error';
      case 'warning':
      case 'warn':
        return 'text-grafana-warning bg-yellow-900/20 border-grafana-warning';
      case 'info':
        return 'text-grafana-info bg-blue-900/20 border-grafana-info';
      case 'success':
        return 'text-grafana-success bg-green-900/20 border-grafana-success';
      case 'debug':
        return 'text-grafana-text-secondary bg-gray-900/20 border-grafana-border';
      default:
        return 'text-grafana-text-secondary bg-gray-900/20 border-grafana-border';
    }
  }, []);

  const getLogTypeIcon = useCallback((type: string): React.ReactNode => {
    switch (type.toLowerCase()) {
      case 'error':
        return (
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      case 'warning':
      case 'warn':
        return (
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'success':
        return (
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      default:
        return (
          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
    }
  }, []);

  const formatTimestamp = useCallback((timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  }, []);

  const getItemSize = useCallback((index: number): number => {
    const log = logs[index];
    if (!log) return 42;

    const baseHeight = 42; // Base height for collapsed row
    const expandedHeight = 200; // Additional height for expanded content
    
    if (expandedRows.has(index)) {
      return baseHeight + expandedHeight;
    }

    // Calculate dynamic height based on log line content
    if (!log.log_line) return baseHeight;

    // Count explicit newlines first
    const explicitNewlines = (log.log_line.match(/\n/g) || []).length;
    
    // Estimate character width and available space for log line column
    const logLineColumnWidth = 400; // Approximate pixel width for log line column
    const charWidth = 7; // Approximate character width in pixels for monospace font
    const charsPerLine = Math.floor(logLineColumnWidth / charWidth);
    
    // Split by newlines and calculate wrapping for each line
    const lines = log.log_line.split('\n');
    let totalLines = 0;
    
    lines.forEach(line => {
      if (line.length === 0) {
        totalLines += 1; // Empty line still takes space
      } else {
        totalLines += Math.ceil(line.length / charsPerLine);
      }
    });
    
    if (totalLines > 1) {
      const lineHeight = 16; // 16px per line
      const additionalHeight = (totalLines - 1) * lineHeight;
      return Math.min(baseHeight + additionalHeight, 160); // Cap at 160px for collapsed state
    }

    return baseHeight;
  }, [logs, expandedRows]);

  const itemData = useMemo(() => ({
    logs,
    getLogTypeColor,
    getLogTypeIcon,
    formatTimestamp,
    expandedRows,
    toggleRow
  }), [logs, getLogTypeColor, getLogTypeIcon, formatTimestamp, expandedRows, toggleRow]);

  if (logs.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <svg className="w-12 h-12 text-gray-300 dark:text-grafana-text-secondary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-grafana-text mb-2">No logs found</h3>
          <p className="text-gray-500 dark:text-grafana-text-secondary">
            Try adjusting your search criteria or check if logs are being ingested
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden">
      <div className="px-3 py-2 border-b border-gray-200 dark:border-grafana-border bg-gray-50 dark:bg-grafana-darker">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-gray-900 dark:text-grafana-text">
            {logs.length} entries
          </h3>
          <div className="text-xs text-gray-500 dark:text-grafana-text-secondary">
            Most recent first • Virtualized rendering
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        {/* Table header */}
        <div className="min-w-full">
          <div className="border-b border-gray-200 dark:border-grafana-border bg-gray-50/50 dark:bg-grafana-darker/50">
            <div className="grid text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider px-2 py-1.5" style={{ gridTemplateColumns: '140px 80px 80px 100px 1fr 30px', gap: '8px' }}>
              <div>Time</div>
              <div>Level</div>
              <div>Session</div>
              <div>Source</div>
              <div>Message</div>
              <div></div>
            </div>
          </div>

          {/* Virtualized List */}
          <List
            ref={listRef}
            height={height}
            itemCount={logs.length}
            itemSize={getItemSize}
            itemData={itemData}
            className="scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100 dark:scrollbar-thumb-grafana-border dark:scrollbar-track-grafana-dark"
          >
            {LogRow}
          </List>
        </div>
      </div>
    </div>
  );
};

export default VirtualizedLogViewer;