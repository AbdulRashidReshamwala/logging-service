import React, { useState } from 'react';
import { Log } from '../helpers/api';

interface LogViewerProps {
  logs: Log[];
}

const LogViewer: React.FC<LogViewerProps> = ({ logs }) => {
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (index: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedRows(newExpanded);
  };

  const getLogTypeColor = (type: string) => {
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
  };

  const getLogTypeIcon = (type: string) => {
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
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  if (logs.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="text-center">
          <svg className="w-12 h-12 text-gray-400 dark:text-grafana-text-secondary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 dark:text-grafana-text mb-2">No logs found</h3>
          <p className="text-gray-500 dark:text-grafana-text-secondary">Try adjusting your filters or time range</p>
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
            Most recent first
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-xs">
          <thead>
            <tr className="border-b border-gray-200 dark:border-grafana-border bg-gray-50/50 dark:bg-grafana-darker/50">
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ width: '140px' }}>
                Time
              </th>
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ width: '80px' }}>
                Level
              </th>
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ width: '80px' }}>
                Session
              </th>
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ width: '100px' }}>
                Source
              </th>
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ minWidth: '400px' }}>
                Message
              </th>
              <th className="px-2 py-1.5 text-left text-xs font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wider" style={{ width: '30px' }}>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-grafana-border/50">
            {logs.map((log, index) => (
              <React.Fragment key={index}>
                <tr className="hover:bg-gray-50 dark:hover:bg-grafana-darker/30 transition-colors">
                  <td className="px-2 py-1.5 whitespace-nowrap text-xs font-mono text-gray-600 dark:text-grafana-text-secondary" style={{ width: '140px' }}>
                    {formatTimestamp(log.timestamp).replace(',', '')}
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap" style={{ width: '80px' }}>
                    <div className={`inline-flex items-center space-x-0.5 px-1.5 py-0.5 rounded text-xs font-medium ${getLogTypeColor(log.log_type)}`}>
                      {getLogTypeIcon(log.log_type)}
                      <span className="uppercase text-xs">{log.log_type}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap text-xs" style={{ width: '80px' }}>
                    <code className="bg-gray-100 dark:bg-grafana-darker px-1.5 py-0.5 rounded text-xs text-gray-700 dark:text-grafana-text font-mono">
                      {log.session_id.substring(0, 6)}
                    </code>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap text-xs text-gray-600 dark:text-grafana-text-secondary truncate" style={{ width: '100px' }}>
                    {log.source}
                  </td>
                  <td className="px-2 py-1.5 text-xs text-gray-900 dark:text-grafana-text" style={{ minWidth: '400px', maxWidth: '800px' }}>
                    <div className="font-mono leading-tight break-words whitespace-pre-wrap">
                      {log.log_line}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 whitespace-nowrap text-right" style={{ width: '30px' }}>
                    <button
                      onClick={() => toggleRow(index)}
                      className="text-grafana-accent hover:text-opacity-80 transition-colors p-0.5"
                    >
                      <svg className={`w-3 h-3 transition-transform ${expandedRows.has(index) ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </td>
                </tr>
                {expandedRows.has(index) && (
                  <tr>
                    <td colSpan={6} className="px-3 py-2.5 bg-gray-50 dark:bg-grafana-darker border-l-2 border-grafana-accent">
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
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LogViewer;