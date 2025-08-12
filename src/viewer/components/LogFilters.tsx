import React, { useState } from 'react';
import { LogQuery } from '../api';

interface LogFiltersProps {
  filters: LogQuery;
  onFiltersChange: (filters: LogQuery) => void;
  onRefresh: () => void;
}

const LogFilters: React.FC<LogFiltersProps> = ({ filters, onFiltersChange, onRefresh }) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onFiltersChange({
      ...filters,
      [name]: value || undefined,
    });
  };

  // Helper function to convert ISO string to datetime-local format
  const toDatetimeLocal = (isoString: string | undefined): string => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const setTimeRange = (range: string) => {
    const now = new Date();
    let startTime: Date;

    switch (range) {
      case '3h':
        startTime = new Date(now.getTime() - 3 * 60 * 60 * 1000);
        break;
      case '1d':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        return;
    }

    setSelectedPreset(range);
    onFiltersChange({
      ...filters,
      startTime: startTime.toISOString(),
      endTime: now.toISOString(),
    });
  };

  const clearFilters = () => {
    setSelectedPreset(null);
    onFiltersChange({ limit: 100 });
  };

  const hasSearchCriteria = Boolean(
    filters.sessionId || 
    filters.providerId || 
    filters.appId || 
    filters.startTime || 
    filters.endTime ||
    filters.logType ||
    filters.source ||
    filters.deviceId ||
    filters.logLine
  );

  const primaryInputClasses = "w-full px-4 py-3 bg-white dark:bg-grafana-darker border-2 border-gray-300 dark:border-grafana-border rounded-lg text-sm text-gray-900 dark:text-grafana-text placeholder-gray-500 dark:placeholder-grafana-text-secondary focus:outline-none focus:ring-2 focus:ring-grafana-accent focus:border-grafana-accent transition-all";
  const secondaryInputClasses = "w-full px-3 py-2 bg-white dark:bg-grafana-darker border border-gray-300 dark:border-grafana-border rounded text-sm text-gray-900 dark:text-grafana-text placeholder-gray-500 dark:placeholder-grafana-text-secondary focus:outline-none focus:ring-2 focus:ring-grafana-accent focus:border-transparent transition-all";
  const primaryLabelClasses = "block text-sm font-semibold text-gray-900 dark:text-grafana-text mb-2";
  const secondaryLabelClasses = "block text-xs font-medium text-gray-700 dark:text-grafana-text-secondary mb-1.5 uppercase tracking-wide";

  return (
    <div className="space-y-6">
      {/* Primary Search Options */}
      <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-grafana-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-grafana-text">Log Search</h3>
            <div className="flex items-center space-x-3">
              {hasSearchCriteria && (
                <div className="text-xs text-grafana-accent bg-grafana-accent/10 px-2 py-1 rounded">
                  {Object.keys(filters).filter(key => key !== 'limit' && filters[key as keyof LogQuery]).length} filter(s) active
                </div>
              )}
              <button
                onClick={clearFilters}
                className="text-xs text-gray-500 dark:text-grafana-text-secondary hover:text-gray-700 dark:hover:text-grafana-text transition-colors"
              >
                Clear all
              </button>
            </div>
          </div>
        </div>
        
        <div className="p-6">
          {/* Primary Filters - Most Important */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div>
              <label className={primaryLabelClasses}>Session ID</label>
              <input
                type="text"
                name="sessionId"
                value={filters.sessionId || ''}
                onChange={handleInputChange}
                className={primaryInputClasses}
                placeholder="Enter session ID to trace user journey"
              />
              <p className="text-xs text-gray-500 dark:text-grafana-text-secondary mt-1">
                Track all logs for a specific user session
              </p>
            </div>

            <div>
              <label className={primaryLabelClasses}>Provider ID</label>
              <input
                type="text"
                name="providerId"
                value={filters.providerId || ''}
                onChange={handleInputChange}
                className={primaryInputClasses}
                placeholder="e.g., auth-service, payment-gateway"
              />
              <p className="text-xs text-gray-500 dark:text-grafana-text-secondary mt-1">
                Filter by service or component provider
              </p>
            </div>

            <div>
              <label className={primaryLabelClasses}>App ID</label>
              <input
                type="text"
                name="appId"
                value={filters.appId || ''}
                onChange={handleInputChange}
                className={primaryInputClasses}
                placeholder="e.g., web-app, mobile-app, api-server"
              />
              <p className="text-xs text-gray-500 dark:text-grafana-text-secondary mt-1">
                Filter by application or service
              </p>
            </div>
          </div>

          {/* Time Range Presets */}
          <div className="mb-6">
            <label className={primaryLabelClasses}>Time Range</label>
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { label: 'Last 3 hours', value: '3h' },
                { label: 'Last 24 hours', value: '1d' },
                { label: 'Last 7 days', value: '7d' },
                { label: 'Last 30 days', value: '30d' },
              ].map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => setTimeRange(preset.value)}
                  className={`px-4 py-2 text-sm rounded-lg border transition-all ${
                    selectedPreset === preset.value
                      ? 'bg-grafana-accent text-white border-grafana-accent'
                      : 'bg-white dark:bg-grafana-darker text-gray-700 dark:text-grafana-text border-gray-300 dark:border-grafana-border hover:border-grafana-accent'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {filters.startTime && filters.endTime && (
              <div className="text-xs text-gray-500 dark:text-grafana-text-secondary">
                From {new Date(filters.startTime).toLocaleString()} to {new Date(filters.endTime).toLocaleString()}
              </div>
            )}
          </div>

          {/* Search Actions */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-sm text-grafana-accent hover:text-opacity-80 transition-colors flex items-center space-x-1"
            >
              <span>{showAdvanced ? 'Hide' : 'Show'} Advanced Filters</span>
              <svg className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            <div className="flex items-center space-x-3">
              <div>
                <select
                  name="limit"
                  value={filters.limit || 100}
                  onChange={handleInputChange}
                  className="px-3 py-2 bg-white dark:bg-grafana-darker border border-gray-300 dark:border-grafana-border rounded text-sm text-gray-900 dark:text-grafana-text focus:outline-none focus:ring-2 focus:ring-grafana-accent focus:border-transparent"
                >
                  <option value="50">50 logs</option>
                  <option value="100">100 logs</option>
                  <option value="200">200 logs</option>
                  <option value="500">500 logs</option>
                  <option value="1000">1000 logs</option>
                </select>
              </div>
              
              <button
                onClick={onRefresh}
                disabled={!hasSearchCriteria}
                className="px-6 py-2 bg-grafana-accent text-white text-sm rounded-lg hover:bg-opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
                <span>Search Logs</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-grafana-border">
            <h4 className="text-sm font-medium text-gray-900 dark:text-grafana-text">Advanced Filters</h4>
          </div>
          
          <div className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              <div>
                <label className={secondaryLabelClasses}>Source</label>
                <input
                  type="text"
                  name="source"
                  value={filters.source || ''}
                  onChange={handleInputChange}
                  className={secondaryInputClasses}
                  placeholder="e.g., api-server"
                />
              </div>

              <div>
                <label className={secondaryLabelClasses}>Device ID</label>
                <input
                  type="text"
                  name="deviceId"
                  value={filters.deviceId || ''}
                  onChange={handleInputChange}
                  className={secondaryInputClasses}
                  placeholder="e.g., device-456"
                />
              </div>

              <div>
                <label className={secondaryLabelClasses}>Log Level</label>
                <select
                  name="logType"
                  value={filters.logType || ''}
                  onChange={handleInputChange}
                  className={secondaryInputClasses}
                >
                  <option value="">All levels</option>
                  <option value="error">Error</option>
                  <option value="warning">Warning</option>
                  <option value="warn">Warn</option>
                  <option value="info">Info</option>
                  <option value="debug">Debug</option>
                  <option value="success">Success</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className={secondaryLabelClasses}>Log Message Contains</label>
              <input
                type="text"
                name="logLine"
                value={filters.logLine || ''}
                onChange={handleInputChange}
                className={secondaryInputClasses}
                placeholder="Search for text within log messages..."
              />
              <p className="text-xs text-gray-500 dark:text-grafana-text-secondary mt-1">
                Search for specific keywords, error messages, or patterns in log content
              </p>
            </div>

            <div>
              <label className={secondaryLabelClasses}>Custom Time Range</label>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="datetime-local"
                  value={toDatetimeLocal(filters.startTime)}
                  onChange={(e) => {
                    setSelectedPreset(null);
                    onFiltersChange({ ...filters, startTime: e.target.value ? new Date(e.target.value).toISOString() : undefined });
                  }}
                  className={secondaryInputClasses}
                  placeholder="Start time"
                />
                <input
                  type="datetime-local"
                  value={toDatetimeLocal(filters.endTime)}
                  onChange={(e) => {
                    setSelectedPreset(null);
                    onFiltersChange({ ...filters, endTime: e.target.value ? new Date(e.target.value).toISOString() : undefined });
                  }}
                  className={secondaryInputClasses}
                  placeholder="End time"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogFilters;