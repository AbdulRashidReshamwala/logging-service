import axios from 'axios';
import { auth } from './config/firebase';

// Use environment-specific API base URL
const getBaseURL = () => {
  // In development, use the proxy
  if (import.meta.env.DEV) {
    return '/api';
  }
  
  // In production, use the full backend URL
  // This will be replaced by your actual Elastic Beanstalk URL
  return (window as any).__API_BASE_URL__ || 'https://your-backend-url.elasticbeanstalk.com/api';
};

const api = axios.create({
  baseURL: getBaseURL(),
});

// Add auth token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const user = auth.currentUser;
      if (user) {
        const token = await user.getIdToken(false);
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.warn('Failed to get auth token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      try {
        // Token might be expired, try refreshing
        const user = auth.currentUser;
        if (user) {
          const token = await user.getIdToken(true); // Force refresh
          error.config.headers.Authorization = `Bearer ${token}`;
          return api.request(error.config);
        }
      } catch (refreshError) {
        console.error('Token refresh failed:', refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export interface LogQuery {
  sessionId?: string;
  deviceId?: string;
  source?: string;
  logType?: string;
  appId?: string;
  providerId?: string;
  startTime?: string;
  endTime?: string;
  logLine?: string;
  limit?: number;
  offset?: number;
}

export interface Log {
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

export interface Stats {
  date: string;
  source: string;
  log_type: string;
  total_logs: number;
  unique_sessions: number;
  unique_devices: number;
}

// AbortController for request cancellation
let currentQueryController: AbortController | null = null;
let currentStatsController: AbortController | null = null;

export const logsApi = {
  async query(params: LogQuery): Promise<{ data: Log[] }> {
    // Cancel previous request if still running
    if (currentQueryController) {
      currentQueryController.abort();
    }
    
    // Create new controller for this request
    currentQueryController = new AbortController();
    
    try {
      const response = await api.get('/logs/query', { 
        params,
        signal: currentQueryController.signal 
      });
      return response.data;
    } catch (error: any) {
      // Don't throw error if request was intentionally cancelled
      if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
        throw new Error('Request cancelled');
      }
      throw error;
    } finally {
      currentQueryController = null;
    }
  },

  async getStats(startDate?: string, endDate?: string): Promise<{ data: Stats[] }> {
    // Cancel previous request if still running
    if (currentStatsController) {
      currentStatsController.abort();
    }
    
    // Create new controller for this request
    currentStatsController = new AbortController();
    
    try {
      const response = await api.get('/logs/stats', { 
        params: { startDate, endDate },
        signal: currentStatsController.signal 
      });
      return response.data;
    } catch (error: any) {
      // Don't throw error if request was intentionally cancelled
      if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
        throw new Error('Request cancelled');
      }
      throw error;
    } finally {
      currentStatsController = null;
    }
  },

  // Method to cancel all ongoing requests
  cancelAllRequests() {
    if (currentQueryController) {
      currentQueryController.abort();
      currentQueryController = null;
    }
    if (currentStatsController) {
      currentStatsController.abort();
      currentStatsController = null;
    }
  },
};