import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logsApi, LogQuery } from './api';
import LogViewer from './components/LogViewer';
import LogFilters from './components/LogFilters';
import LoginScreen from './components/LoginScreen';
import UserProfile from './components/UserProfile';
import { useTheme } from './context/ThemeContext';
import { useAuth } from './context/AuthContext';

function App() {
  const [filters, setFilters] = useState<LogQuery>({ limit: 100 });
  const [activeTab, setActiveTab] = useState<'logs'>('logs');
  const [showToast, setShowToast] = useState(false);
  const [urlParamsLoaded, setUrlParamsLoaded] = useState(false);
  const { darkMode, toggleDarkMode } = useTheme();
  const { user, loading, isAuthorized } = useAuth();

  // URL parameter management - load URL params after user is authenticated
  useEffect(() => {
    console.log('🔄 URL param loading effect triggered');
    console.log('👤 User:', !!user);
    console.log('🔐 Authorized:', isAuthorized);
    console.log('⏳ Loading:', loading);
    console.log('🌐 Current URL:', window.location.href);
    
    // Only load URL parameters if user is authenticated and authorized
    if (!user || !isAuthorized || loading) {
      console.log('❌ URL param loading blocked - auth not ready');
      return;
    }

    // If already loaded, don't load again
    if (urlParamsLoaded) {
      console.log('ℹ️ URL params already loaded, skipping');
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    console.log('📋 URL params string:', urlParams.toString());
    
    const initialFilters: LogQuery = { limit: 100 };

    // Read filters from URL
    if (urlParams.get('sessionId')) {
      initialFilters.sessionId = urlParams.get('sessionId')!;
      console.log('🆔 Found sessionId:', initialFilters.sessionId);
    }
    if (urlParams.get('providerId')) {
      initialFilters.providerId = urlParams.get('providerId')!;
      console.log('🏢 Found providerId:', initialFilters.providerId);
    }
    if (urlParams.get('appId')) {
      initialFilters.appId = urlParams.get('appId')!;
      console.log('📱 Found appId:', initialFilters.appId);
    }
    if (urlParams.get('logType')) {
      initialFilters.logType = urlParams.get('logType')!;
      console.log('🏷️ Found logType:', initialFilters.logType);
    }
    if (urlParams.get('deviceId')) {
      initialFilters.deviceId = urlParams.get('deviceId')!;
      console.log('📱 Found deviceId:', initialFilters.deviceId);
    }
    if (urlParams.get('source')) {
      initialFilters.source = urlParams.get('source')!;
      console.log('📡 Found source:', initialFilters.source);
    }
    if (urlParams.get('logLine')) {
      initialFilters.logLine = urlParams.get('logLine')!;
      console.log('📝 Found logLine:', initialFilters.logLine);
    }
    if (urlParams.get('startTime')) {
      initialFilters.startTime = urlParams.get('startTime')!;
      console.log('⏰ Found startTime:', initialFilters.startTime);
    }
    if (urlParams.get('endTime')) {
      initialFilters.endTime = urlParams.get('endTime')!;
      console.log('⏰ Found endTime:', initialFilters.endTime);
    }
    if (urlParams.get('limit')) {
      initialFilters.limit = parseInt(urlParams.get('limit')!);
      console.log('📊 Found limit:', initialFilters.limit);
    }

    console.log('✅ Final parsed filters:', initialFilters);

    // Only update filters if there are URL parameters (to avoid overriding existing filters)
    if (urlParams.toString()) {
      console.log('🔄 Setting filters from URL params');
      setFilters(initialFilters);
    } else {
      console.log('ℹ️ No URL params found, keeping default filters');
    }

    // Mark URL params as loaded
    setUrlParamsLoaded(true);
    console.log('✅ URL params loading completed');
  }, [user, isAuthorized, loading, urlParamsLoaded]);

  // Update URL when filters change (only after URL params have been loaded initially)
  useEffect(() => {
    console.log('🔗 URL update effect triggered');
    console.log('🔍 Current filters:', filters);
    console.log('📥 URL params loaded:', urlParamsLoaded);
    
    // Don't update URL until we've had a chance to load URL parameters first
    if (!urlParamsLoaded) {
      console.log('⏸️ Skipping URL update - waiting for URL params to load first');
      return;
    }
    
    const urlParams = new URLSearchParams();

    // Add non-empty filters to URL
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        urlParams.set(key, value.toString());
      }
    });


    const newUrl = `${window.location.pathname}?${urlParams.toString()}`;
    console.log('🌐 Updating URL to:', newUrl);
    window.history.replaceState({}, '', newUrl);
  }, [filters, urlParamsLoaded]);

  const handleDownloadLogs = () => {
    const urlParams = new URLSearchParams();
    
    // Add current filters to download URL
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && key !== 'limit') {
        urlParams.set(key, value.toString());
      }
    });

    // Set higher limit for download
    urlParams.set('limit', '10000');

    const downloadUrl = `/api/logs/download?${urlParams.toString()}`;
    window.open(downloadUrl, '_blank');
  };

  const handleShareUrl = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }).catch(err => {
      console.error('Failed to copy URL:', err);
    });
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

  const { data: logsData, isLoading, error, refetch } = useQuery({
    queryKey: ['logs', filters],
    queryFn: () => logsApi.query(filters),
    enabled: hasSearchCriteria && user && isAuthorized,
  });

  // Show loading spinner while checking auth
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-grafana-dark flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-grafana-accent border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-gray-600 dark:text-grafana-text-secondary">Loading LogStream...</p>
        </div>
      </div>
    );
  }

  // Show login screen if not authenticated or not authorized
  if (!user || !isAuthorized) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-grafana-dark transition-colors">
      {/* Grafana-style sidebar */}
      <div className="fixed left-0 top-0 h-full w-16 bg-white dark:bg-grafana-darker border-r border-gray-200 dark:border-grafana-border flex flex-col items-center py-4 z-50">
        <div className="w-8 h-8 bg-grafana-accent rounded mb-8 flex items-center justify-center">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        
        <nav className="flex flex-col space-y-4">
          {/* Navigation removed - single page app now */}
        </nav>
        
        <div className="mt-auto">
          <button
            onClick={toggleDarkMode}
            className="w-8 h-8 rounded flex items-center justify-center text-gray-400 dark:text-grafana-text-secondary hover:text-gray-600 dark:hover:text-grafana-text transition-colors"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Main content area */}
      <div className="ml-16">
        {/* Header */}
        <header className="bg-white dark:bg-grafana-panel border-b border-gray-200 dark:border-grafana-border">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center space-x-3">
                  <svg className="w-6 h-6 text-grafana-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <div>
                    <h1 className="text-2xl font-semibold text-gray-900 dark:text-grafana-text">
                      LogStream • Explorer
                    </h1>
                    <p className="text-sm text-gray-500 dark:text-grafana-text-secondary">
                      High-performance log search and analysis
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2 text-xs text-gray-500 dark:text-grafana-text-secondary">
                  <div className="w-2 h-2 bg-grafana-success rounded-full"></div>
                  <span>Connected</span>
                </div>
                
                <div className="flex items-center space-x-2">
                    {hasSearchCriteria && (
                      <button
                        onClick={handleShareUrl}
                        className="px-3 py-1.5 bg-gray-600 dark:bg-grafana-panel text-white text-sm rounded hover:bg-opacity-90 transition-all flex items-center space-x-1"
                        title="Copy shareable URL to clipboard"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                        </svg>
                        <span>Share</span>
                      </button>
                    )}
                    
                    {hasSearchCriteria && logsData?.data && logsData.data.length > 0 && (
                      <button
                        onClick={handleDownloadLogs}
                        className="px-3 py-1.5 bg-grafana-success text-white text-sm rounded hover:bg-opacity-90 transition-all flex items-center space-x-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <span>Download</span>
                      </button>
                    )}
                    
                    <button
                      onClick={() => refetch()}
                      disabled={isLoading}
                      className="px-3 py-1.5 bg-grafana-accent text-white text-sm rounded hover:bg-opacity-90 transition-all disabled:opacity-50"
                    >
                      {isLoading ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Loading...</span>
                        </div>
                      ) : (
                        'Refresh'
                      )}
                    </button>
                  </div>
                )}
                
                <UserProfile />
                </div>
            </div>
          </div>
        </header>

        {/* Main panel */}
        <main className="p-6">
          <div className="space-y-6">
              <LogFilters
                filters={filters}
                onFiltersChange={setFilters}
                onRefresh={() => refetch()}
              />
              
              <div className="bg-white dark:bg-grafana-panel rounded-lg border border-gray-200 dark:border-grafana-border shadow-grafana">
                {!hasSearchCriteria ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <svg className="w-16 h-16 text-gray-300 dark:text-grafana-text-secondary mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-grafana-text mb-2">Ready to explore</h3>
                      <p className="text-gray-500 dark:text-grafana-text-secondary max-w-md">
                        Start by entering search criteria above - Session ID, Provider ID, App ID, time range, or message content
                      </p>
                    </div>
                  </div>
                ) : isLoading ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <div className="w-8 h-8 border-2 border-grafana-accent border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      <p className="text-gray-600 dark:text-grafana-text-secondary">Loading logs...</p>
                    </div>
                  </div>
                ) : error ? (
                  <div className="p-6 border-l-4 border-grafana-error bg-red-50 dark:bg-red-900/20">
                    <div className="flex items-center">
                      <div className="w-5 h-5 text-grafana-error mr-3">
                        <svg fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-grafana-error font-medium">Error loading logs</h3>
                        <p className="text-sm text-gray-600 dark:text-grafana-text-secondary mt-1">
                          {(error as Error).message}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Always use regular LogViewer (virtualized viewer disabled due to UI issues)
                  <LogViewer logs={logsData?.data || []} />
                )}
              </div>
            </div>
        </main>
      </div>

      {/* Toast notification */}
      {showToast && (
        <div className="fixed bottom-4 right-4 bg-grafana-success text-white px-4 py-2 rounded-lg shadow-lg z-50 flex items-center space-x-2 animate-slide-up">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>URL copied to clipboard!</span>
        </div>
      )}
    </div>
  );
}

export default App;