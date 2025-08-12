import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logsApi, Stats } from '../api';

const StatsPanel: React.FC = () => {
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date().toISOString(),
  });
  const [selectedPreset, setSelectedPreset] = useState<string>('7d');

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
    setDateRange({
      startDate: startTime.toISOString(),
      endDate: now.toISOString(),
    });
  };

  const { data: statsData, isLoading, error } = useQuery({
    queryKey: ['stats', dateRange],
    queryFn: () => logsApi.getStats(dateRange.startDate, dateRange.endDate),
  });

  const aggregateStats = (stats: Stats[]) => {
    const totals = {
      totalLogs: 0,
      uniqueSessions: 0,
      uniqueDevices: 0,
    };

    const bySource: Record<string, number> = {};
    const byType: Record<string, number> = {};
    const byDate: Record<string, number> = {};

    stats.forEach((stat) => {
      // Ensure we're adding numbers, not concatenating strings
      totals.totalLogs += Number(stat.total_logs) || 0;
      totals.uniqueSessions = Math.max(totals.uniqueSessions, Number(stat.unique_sessions) || 0);
      totals.uniqueDevices = Math.max(totals.uniqueDevices, Number(stat.unique_devices) || 0);

      const logCount = Number(stat.total_logs) || 0;
      bySource[stat.source] = (bySource[stat.source] || 0) + logCount;
      byType[stat.log_type] = (byType[stat.log_type] || 0) + logCount;
      byDate[stat.date] = (byDate[stat.date] || 0) + logCount;
    });

    return { totals, bySource, byType, byDate };
  };

  const stats = statsData?.data ? aggregateStats(statsData.data) : null;

  const inputClasses = "px-3 py-2 bg-white dark:bg-grafana-darker border border-gray-300 dark:border-grafana-border rounded text-sm text-gray-900 dark:text-grafana-text focus:outline-none focus:ring-2 focus:ring-grafana-accent focus:border-transparent";

  const StatCard: React.FC<{ title: string; value: string | number; icon: React.ReactNode; color?: string }> = ({ 
    title, value, icon, color = 'text-grafana-accent' 
  }) => (
    <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana p-6">
      <div className="flex items-center">
        <div className={`flex-shrink-0 ${color}`}>
          {icon}
        </div>
        <div className="ml-4 flex-1">
          <dt className="text-sm font-medium text-gray-500 dark:text-grafana-text-secondary uppercase tracking-wide">
            {title}
          </dt>
          <dd className="text-2xl font-bold text-gray-900 dark:text-grafana-text">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </dd>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Time Range Controls */}
      <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
        <div className="px-4 py-3 border-b border-gray-200 dark:border-grafana-border">
          <h3 className="text-sm font-medium text-gray-900 dark:text-grafana-text">Time Range</h3>
        </div>
        <div className="p-4">
          {/* Time Range Presets */}
          <div className="mb-4">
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
            {dateRange.startDate && dateRange.endDate && (
              <div className="text-xs text-gray-500 dark:text-grafana-text-secondary">
                From {new Date(dateRange.startDate).toLocaleString()} to {new Date(dateRange.endDate).toLocaleString()}
              </div>
            )}
          </div>

          {/* Custom Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-grafana-text-secondary mb-1.5 uppercase tracking-wide">
                Custom Start
              </label>
              <input
                type="datetime-local"
                value={dateRange.startDate ? new Date(dateRange.startDate).toISOString().slice(0, 16) : ''}
                onChange={(e) => {
                  setSelectedPreset('');
                  setDateRange({ ...dateRange, startDate: e.target.value ? new Date(e.target.value).toISOString() : '' });
                }}
                className={inputClasses}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-grafana-text-secondary mb-1.5 uppercase tracking-wide">
                Custom End
              </label>
              <input
                type="datetime-local"
                value={dateRange.endDate ? new Date(dateRange.endDate).toISOString().slice(0, 16) : ''}
                onChange={(e) => {
                  setSelectedPreset('');
                  setDateRange({ ...dateRange, endDate: e.target.value ? new Date(e.target.value).toISOString() : '' });
                }}
                className={inputClasses}
              />
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-grafana-accent border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-gray-600 dark:text-grafana-text-secondary">Loading statistics...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-6 border-l-4 border-grafana-error bg-red-50 dark:bg-red-900/20 rounded">
          <div className="flex items-center">
            <div className="w-5 h-5 text-grafana-error mr-3">
              <svg fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h3 className="text-grafana-error font-medium">Error loading statistics</h3>
              <p className="text-sm text-gray-600 dark:text-grafana-text-secondary mt-1">
                {(error as Error).message}
              </p>
            </div>
          </div>
        </div>
      ) : stats ? (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              title="Total Logs"
              value={stats.totals.totalLogs}
              icon={
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                  <path fillRule="evenodd" d="M4 5a2 2 0 012-2v1a1 1 0 001 1h6a1 1 0 001-1V3a2 2 0 012 2v6a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm2.5 7a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm2.45 4a2.5 2.5 0 10-4.9 0h4.9zM12 9a1 1 0 100 2h3a1 1 0 100-2h-3zm-1 4a1 1 0 011-1h3a1 1 0 110 2h-3a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              }
              color="text-grafana-accent"
            />
            
            <StatCard
              title="Unique Sessions"
              value={stats.totals.uniqueSessions}
              icon={
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
              }
              color="text-grafana-success"
            />
            
            <StatCard
              title="Unique Devices"
              value={stats.totals.uniqueDevices}
              icon={
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              }
              color="text-grafana-warning"
            />
          </div>

          {/* Breakdown Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-grafana-border">
                <h3 className="text-sm font-medium text-gray-900 dark:text-grafana-text">Logs by Source</h3>
              </div>
              <div className="p-4">
                <div className="space-y-3">
                  {Object.entries(stats.bySource)
                    .sort(([, a], [, b]) => b - a)
                    .map(([source, count], index) => (
                      <div key={source} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            index === 0 ? 'bg-grafana-accent' :
                            index === 1 ? 'bg-grafana-success' :
                            index === 2 ? 'bg-grafana-warning' : 'bg-grafana-text-secondary'
                          }`}></div>
                          <span className="text-sm text-gray-900 dark:text-grafana-text font-medium">{source}</span>
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-grafana-text">
                          {count.toLocaleString()}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
              <div className="px-4 py-3 border-b border-gray-200 dark:border-grafana-border">
                <h3 className="text-sm font-medium text-gray-900 dark:text-grafana-text">Logs by Type</h3>
              </div>
              <div className="p-4">
                <div className="space-y-3">
                  {Object.entries(stats.byType)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10)
                    .map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className={`w-3 h-3 rounded-full ${
                            type === 'error' ? 'bg-grafana-error' :
                            type === 'warning' ? 'bg-grafana-warning' :
                            type === 'success' ? 'bg-grafana-success' :
                            type === 'info' ? 'bg-grafana-info' : 'bg-grafana-text-secondary'
                          }`}></div>
                          <span className="text-sm text-gray-900 dark:text-grafana-text font-medium uppercase">
                            {type}
                          </span>
                        </div>
                        <span className="text-sm font-semibold text-gray-900 dark:text-grafana-text">
                          {count.toLocaleString()}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
            <div className="px-4 py-3 border-b border-gray-200 dark:border-grafana-border">
              <h3 className="text-sm font-medium text-gray-900 dark:text-grafana-text">Daily Log Volume</h3>
            </div>
            <div className="p-4">
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {Object.entries(stats.byDate)
                  .sort(([a], [b]) => b.localeCompare(a))
                  .map(([date, count], index) => {
                    const maxCount = Math.max(...Object.values(stats.byDate));
                    const percentage = (count / maxCount) * 100;
                    
                    return (
                      <div key={date} className="space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-600 dark:text-grafana-text-secondary font-mono">
                            {date}
                          </span>
                          <span className="text-sm font-semibold text-gray-900 dark:text-grafana-text">
                            {count.toLocaleString()}
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 dark:bg-grafana-darker rounded-full h-2">
                          <div 
                            className="bg-grafana-accent h-2 rounded-full transition-all duration-300"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
};

export default StatsPanel;