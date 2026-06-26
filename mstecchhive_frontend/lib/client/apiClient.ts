/**
 * Centralized API Client
 * Main client for making API requests with interceptors, retry logic, and error handling
 */

import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, AxiosError } from 'axios';
import {
  IApiClient,
  BaseApiResponse,
  ApiRequestConfig,
  RequestOptions,
  RequestInterceptor,
  ResponseInterceptor,
  ErrorInterceptor,
  ApiClientConfig,
  RetryConfig,
} from '../types/api.types';
import { env } from '../config/env';

interface PendingApiRequest {
  method: 'get' | 'post' | 'put' | 'patch' | 'delete';
  url: string;
  data?: unknown;
  config?: ApiRequestConfig;
  resolve: (value: AxiosResponse) => void;
  reject: (error: Error) => void;
}

class ApiClient implements IApiClient {
  private client: AxiosInstance;
  private requestInterceptors: RequestInterceptor[] = [];
  private responseInterceptors: ResponseInterceptor[] = [];
  private errorInterceptors: ErrorInterceptor[] = [];
  private config: ApiClientConfig;
  
  // Rate limiting and throttling
  private requestQueue: PendingApiRequest[] = [];
  private isProcessingQueue = false;
  private lastRequestTime = 0;
  private minRequestInterval = 50; // Reduced from 300ms to improve responsiveness
  private maxConcurrentRequests = 10; // Increased from 1 to allow parallel fetching
  private activeRequests = 0;
  private rateLimitedUntil = 0;
  private readonly RATE_LIMIT_COOLDOWN = 30000; // 30 seconds cooldown (reduced from 1 minute)

  constructor(config: Partial<ApiClientConfig> = {}) {
    // Use centralized environment configuration
    const apiUrl = config.baseURL || env.apiUrl;
    
    // Validate API URL
    if (!apiUrl) {
      const isProduction = typeof window !== 'undefined' && 
        window.location.hostname !== 'localhost' && 
        window.location.hostname !== '127.0.0.1' && 
        !window.location.hostname.startsWith('192.168.') && 
        !window.location.hostname.startsWith('10.');
        
      if (isProduction) {
        console.error('❌ API URL not configured for production!');
        console.error('Current API URL:', apiUrl);
        console.error('Please set NEXT_PUBLIC_API_URL in Vercel environment variables');
      } else {
        console.warn('⚠️ API URL not configured. Using default: http://localhost:5001/api');
      }
    }

    this.config = {
      baseURL: apiUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: false,
      ...config,
    };
    
    // Log API configuration in development
    if (env.isDevelopment && typeof window !== 'undefined') {
      console.log('🔌 API Client initialized:', {
        baseURL: this.config.baseURL,
        environment: env.nodeEnv,
      });
    }

    this.client = axios.create({
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      headers: this.config.headers,
      withCredentials: this.config.withCredentials,
    });

    // Load rate limit state from localStorage
    if (typeof window !== 'undefined') {
      try {
        const rateLimitState = localStorage.getItem('api_rate_limit');
        if (rateLimitState) {
          const parsed = JSON.parse(rateLimitState);
          const until = parsed.until || 0;
          // Only restore if not expired (more than 5 minutes old)
          if (until > Date.now() && until < Date.now() + 300000) {
            this.rateLimitedUntil = until;
          } else {
            // Clear stale rate limit
            localStorage.removeItem('api_rate_limit');
          }
        }
      } catch (error) {
        // Ignore errors
      }
    }

    this.setupInterceptors();
  }

  private isRateLimited(): boolean {
    // Auto-clear stale rate limits (if more than 5 minutes old, clear it)
    if (this.rateLimitedUntil > 0 && Date.now() > this.rateLimitedUntil + 300000) {
      this.clearRateLimit();
      return false;
    }
    return Date.now() < this.rateLimitedUntil;
  }

  private setRateLimited(): void {
    // Only set rate limit if not already set (to avoid extending cooldown unnecessarily)
    if (!this.isRateLimited()) {
      this.rateLimitedUntil = Date.now() + this.RATE_LIMIT_COOLDOWN;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('api_rate_limit', JSON.stringify({ until: this.rateLimitedUntil }));
        } catch (error) {
          // Ignore errors
        }
      }
    }
  }

  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return;
    }

    // If rate limited, wait for cooldown if reasonable (less than 10 seconds)
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) {
        // Wait for cooldown to expire
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.clearRateLimit(); // Clear after waiting
      } else if (waitTime > 0) {
        // Wait time too long, reject requests
        while (this.requestQueue.length > 0) {
          const request = this.requestQueue.shift();
          if (request) {
            request.reject(new Error('Rate limit exceeded. Please try again later.'));
          }
        }
        return;
      }
    }

    this.isProcessingQueue = true;

    while (this.requestQueue.length > 0 && this.activeRequests < this.maxConcurrentRequests && !this.isRateLimited()) {
      const request = this.requestQueue.shift();
      if (!request) break;

      this.activeRequests++;

      // Throttle requests
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      if (timeSinceLastRequest < this.minRequestInterval) {
        await new Promise(resolve => setTimeout(resolve, this.minRequestInterval - timeSinceLastRequest));
      }

      // Execute the request
      const requestFn = () => {
        switch (request.method) {
          case 'get':
            return this.client.get(request.url, request.config as AxiosRequestConfig);
          case 'post':
            return this.client.post(request.url, request.data, request.config as AxiosRequestConfig);
          case 'put':
            return this.client.put(request.url, request.data, request.config as AxiosRequestConfig);
          case 'patch':
            return this.client.patch(request.url, request.data, request.config as AxiosRequestConfig);
          case 'delete':
            return this.client.delete(request.url, request.config as AxiosRequestConfig);
        }
      };

      requestFn()
        .then(response => {
          request.resolve(response);
          this.lastRequestTime = Date.now();
        })
        .catch((error: unknown) => {
          if (axios.isAxiosError(error)) {
            // If rate limited, set cooldown (don't reject remaining requests - let them wait)
            if (error.response?.status === 429 || 
                error.message?.toLowerCase().includes('too many requests') ||
                (error.response?.data as any)?.error?.toLowerCase().includes('too many requests')) {
              this.setRateLimited();
            }
            request.reject(this.handleError(error));
          } else {
            // Already handled error or standard error
            request.reject(error as Error);
          }
        })
        .finally(() => {
          this.activeRequests--;
          // Continue processing queue (will handle rate limit waiting if needed)
          if (this.requestQueue.length > 0) {
            this.processQueue();
          }
        });
    }

    this.isProcessingQueue = false;
  }

  private async queueRequest<T>(
    method: 'get' | 'post' | 'put' | 'patch' | 'delete',
    url: string,
    data?: unknown,
    config?: ApiRequestConfig
  ): Promise<AxiosResponse<T>> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({
        method,
        url,
        data,
        config,
        resolve: resolve as (value: AxiosResponse) => void,
        reject,
      });

      this.processQueue();
    });
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.client.interceptors.request.use(
      async (config) => {
        // Apply custom request interceptors
        let modifiedConfig = config;
        for (const interceptor of this.requestInterceptors) {
          modifiedConfig = (await interceptor(modifiedConfig as any)) as any;
        }

        // If data is FormData, remove Content-Type header to let browser set it with boundary
        if (modifiedConfig.data instanceof FormData) {
          if (modifiedConfig.headers) {
            delete modifiedConfig.headers['Content-Type'];
          }
        }

        // Add auth token (admin or employee)
        if (typeof window !== 'undefined') {
          // Check for employee token first (for employee routes)
          let token = localStorage.getItem('employeeToken');
          if (!token) {
            // Check for tracker token (employee tracker dashboard)
            token = localStorage.getItem('tracker_token');
          }
          if (!token) {
            // Fall back to admin token
            token = localStorage.getItem('token');
          }
          if (token && modifiedConfig.headers) {
            modifiedConfig.headers.Authorization = `Bearer ${token}`;
          }
        }

        return modifiedConfig;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      async (response) => {
        // Apply custom response interceptors
        let modifiedResponse = response;
        for (const interceptor of this.responseInterceptors) {
          modifiedResponse = (await interceptor(modifiedResponse)) as AxiosResponse;
        }
        return modifiedResponse;
      },
      async (error: AxiosError) => {
        // Apply custom error interceptors
        let modifiedError = error;
        for (const interceptor of this.errorInterceptors) {
          modifiedError = (await interceptor(modifiedError)) as AxiosError;
        }

        // Handle 401 Unauthorized
        if (error.response?.status === 401) {
          // Don't redirect if it's a login attempt failure (let the component handle the error)
          const isLoginRequest = error.config?.url?.includes('/login');
          
          if (!isLoginRequest && typeof window !== 'undefined') {
            // Check if it's an employee route
            const employeeToken = localStorage.getItem('employeeToken');
            const trackerToken = localStorage.getItem('tracker_token');
            if (employeeToken) {
              localStorage.removeItem('employeeToken');
              localStorage.removeItem('employee');
            }
            if (trackerToken) {
              localStorage.removeItem('tracker_token');
              localStorage.removeItem('tracker_user');
            }
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
          }
        }

        // Handle 429 Rate Limit
        if (error.response?.status === 429) {
          this.setRateLimited();
        }

        return Promise.reject(this.handleError(error));
      }
    );
  }

  private handleError(error: AxiosError): Error {
    if (error.response) {
      // Server responded with error
      const errorData = error.response.data as Record<string, unknown>;
      const statusCode = error.response.status;
      
      // Try multiple possible error message fields
      let errorMessage = 
        (errorData?.error as string) || 
        (errorData?.message as string) || 
        (errorData?.msg as string) ||
        (Array.isArray(errorData?.errors) && (errorData.errors as any[])[0]?.msg) ||
        (Array.isArray(errorData?.errors) && (errorData.errors as any[])[0]?.message);
      
      // If still no message, provide status-based default messages
      if (!errorMessage || errorMessage === 'An error occurred') {
        switch (statusCode) {
          case 400:
            errorMessage = 'Bad request. Please check your input.';
            break;
          case 401:
            errorMessage = 'Unauthorized. Please log in again.';
            break;
          case 403:
            errorMessage = 'Forbidden. You do not have permission.';
            break;
          case 404:
            errorMessage = 'Resource not found.';
            break;
          case 409:
            errorMessage = 'Conflict. This resource already exists.';
            break;
          case 422:
            errorMessage = 'Validation error. Please check your input.';
            break;
          case 429:
            errorMessage = 'Too many requests. Please try again later.';
            break;
          case 500:
            errorMessage = 'Server error. Please try again later.';
            break;
          case 503:
            errorMessage = 'Service unavailable. Please try again later.';
            break;
          default:
            errorMessage = `Request failed with status ${statusCode}.`;
        }
      }
      
      // Log error details in development (but skip 404s and expected 401 login/auth failures as they are handled by fallback)
      const isExpectedAuthFailure = statusCode === 401 && (
        error.config?.url?.includes('/login') || 
        error.config?.url?.includes('/auth/me') || 
        error.config?.url?.includes('/auth/get-me')
      );
      
      if (env.isDevelopment && typeof window !== 'undefined' && statusCode !== 404 && !isExpectedAuthFailure) {
        try {
          // Safely serialize error data
          const serializedData = errorData && typeof errorData === 'object' 
            ? JSON.parse(JSON.stringify(errorData, (key, value) => {
                // Remove circular references
                if (key === 'originalError' || key === 'config') return undefined;
                return value;
              }))
            : errorData;
          
          console.error('API Error:', JSON.stringify({
            status: statusCode,
            message: errorMessage,
            data: serializedData,
            url: error.config?.url,
            method: error.config?.method,
          }, null, 2));
        } catch (serializeError) {
          // If serialization fails, log basic info
          console.error('API Error:', JSON.stringify({
            status: statusCode,
            message: errorMessage,
            url: error.config?.url,
            method: error.config?.method,
            note: 'Error data could not be serialized',
          }, null, 2));
        }
      }
      
      const apiError = new Error(errorMessage) as Error & { 
        statusCode?: number; 
        data?: unknown;
        originalError?: AxiosError;
      };
      apiError.statusCode = statusCode;
      apiError.data = errorData;
      apiError.originalError = error;
      return apiError;
    } else if (error.request) {
      // Request was made but no response received
      const networkError = new Error('Network error. Please check your connection and try again.') as Error & {
        isNetworkError?: boolean;
        originalError?: AxiosError;
      };
      networkError.isNetworkError = true;
      networkError.originalError = error;
      
      // Log network error in development
      if (env.isDevelopment && typeof window !== 'undefined') {
        console.error('Network Error:', {
          message: 'No response received from server',
          url: error.config?.url,
          method: error.config?.method,
        });
      }
      
      return networkError;
    } else {
      // Something else happened (configuration error, etc.)
      const configError = new Error(error.message || 'An unexpected error occurred') as Error & {
        originalError?: AxiosError;
      };
      configError.originalError = error;
      
      if (env.isDevelopment && typeof window !== 'undefined') {
        console.error('Configuration Error:', error);
      }
      
      return configError;
    }
  }

  private async retryRequest(
    requestFn: () => Promise<AxiosResponse>,
    retryConfig: RetryConfig,
    retryCount = 0
  ): Promise<AxiosResponse> {
    try {
      return await requestFn();
    } catch (error: unknown) {
      const axiosError = error as AxiosError;
      if (retryCount < retryConfig.retries) {
        const shouldRetry = retryConfig.retryCondition
          ? retryConfig.retryCondition(axiosError)
          : (axiosError.response?.status ?? 0) >= 500;

        if (shouldRetry) {
          await new Promise((resolve) => setTimeout(resolve, retryConfig.retryDelay));
          return this.retryRequest(requestFn, retryConfig, retryCount + 1);
        }
      }
      throw error;
    }
  }

  // Add interceptors
  addRequestInterceptor(interceptor: RequestInterceptor): void {
    this.requestInterceptors.push(interceptor);
  }

  addResponseInterceptor(interceptor: ResponseInterceptor): void {
    this.responseInterceptors.push(interceptor);
  }

  addErrorInterceptor(interceptor: ErrorInterceptor): void {
    this.errorInterceptors.push(interceptor);
  }

  // HTTP Methods
  async get<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    // If rate limited, wait for cooldown to expire, then retry once
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) { // Only wait if less than 10 seconds
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.rateLimitedUntil = 0; // Clear rate limit after waiting
        if (typeof window !== 'undefined') {
          localStorage.removeItem('api_rate_limit');
        }
      } else if (waitTime > 0) {
        // If wait time is too long, throw error
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    try {
      // Use queue for throttling
      const response = await this.queueRequest<T>('get', url, undefined, config);
      return response.data as BaseApiResponse<T>;
    } catch (error: any) {
      // Re-throw rate limit errors
      if (error?.message?.toLowerCase().includes('rate limit')) {
        throw error;
      }
      throw this.handleError(error as AxiosError);
    }
  }

  async post<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    // If rate limited, wait for cooldown to expire, then retry once
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) { // Only wait if less than 10 seconds
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.rateLimitedUntil = 0; // Clear rate limit after waiting
        if (typeof window !== 'undefined') {
          localStorage.removeItem('api_rate_limit');
        }
      } else if (waitTime > 0) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    try {
      // Merge timeout from config if provided
      const axiosConfig: ApiRequestConfig = {
        ...config,
        timeout: config?.timeout || this.config.timeout,
      };
      
      // Use queue for throttling
      const response = await this.queueRequest<T>('post', url, data, axiosConfig);
      return response.data as BaseApiResponse<T>;
    } catch (error: any) {
      // Re-throw rate limit errors
      if (error?.message?.toLowerCase().includes('rate limit')) {
        throw error;
      }
      throw this.handleError(error as AxiosError);
    }
  }

  async put<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    // If rate limited, wait for cooldown to expire, then retry once
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) { // Only wait if less than 10 seconds
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.rateLimitedUntil = 0; // Clear rate limit after waiting
        if (typeof window !== 'undefined') {
          localStorage.removeItem('api_rate_limit');
        }
      } else if (waitTime > 0) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    try {
      // Use queue for throttling
      const response = await this.queueRequest<T>('put', url, data, config);
      return response.data as BaseApiResponse<T>;
    } catch (error: any) {
      // Re-throw rate limit errors
      if (error?.message?.toLowerCase().includes('rate limit')) {
        throw error;
      }
      throw this.handleError(error as AxiosError);
    }
  }

  async patch<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    // If rate limited, wait for cooldown to expire, then retry once
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) { // Only wait if less than 10 seconds
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.rateLimitedUntil = 0; // Clear rate limit after waiting
        if (typeof window !== 'undefined') {
          localStorage.removeItem('api_rate_limit');
        }
      } else if (waitTime > 0) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    try {
      // Use queue for throttling
      const response = await this.queueRequest<T>('patch', url, data, config);
      return response.data as BaseApiResponse<T>;
    } catch (error: any) {
      // Re-throw rate limit errors
      if (error?.message?.toLowerCase().includes('rate limit')) {
        throw error;
      }
      throw this.handleError(error as AxiosError);
    }
  }

  async delete<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    // If rate limited, wait for cooldown to expire, then retry once
    if (this.isRateLimited()) {
      const waitTime = this.rateLimitedUntil - Date.now();
      if (waitTime > 0 && waitTime < 10000) { // Only wait if less than 10 seconds
        await new Promise(resolve => setTimeout(resolve, waitTime + 100));
        this.rateLimitedUntil = 0; // Clear rate limit after waiting
        if (typeof window !== 'undefined') {
          localStorage.removeItem('api_rate_limit');
        }
      } else if (waitTime > 0) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
    }

    try {
      // Use queue for throttling
      const response = await this.queueRequest<T>('delete', url, undefined, config);
      return response.data as BaseApiResponse<T>;
    } catch (error: any) {
      // Re-throw rate limit errors
      if (error?.message?.toLowerCase().includes('rate limit')) {
        throw error;
      }
      throw this.handleError(error as AxiosError);
    }
  }

  // Get underlying axios instance (for advanced use cases)
  getInstance(): AxiosInstance {
    return this.client;
  }

  // Update base URL
  setBaseURL(baseURL: string): void {
    this.config.baseURL = baseURL;
    this.client.defaults.baseURL = baseURL;
  }

  // Update default headers
  setHeader(key: string, value: string): void {
    this.config.headers[key] = value;
    this.client.defaults.headers.common[key] = value;
  }

  // Clear rate limit state
  clearRateLimit(): void {
    this.rateLimitedUntil = 0;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('api_rate_limit');
    }
  }

  // Get rate limit status
  getRateLimitStatus(): { isLimited: boolean; until: number } {
    return {
      isLimited: this.isRateLimited(),
      until: this.rateLimitedUntil
    };
  }
}

// Create and export singleton instance
export const apiClient = new ApiClient({
  retryConfig: {
    retries: 3,
    retryDelay: 1000,
    retryCondition: (error: any) => {
      // Retry on network errors or 5xx status codes
      return !error.response || (error.response.status >= 500 && error.response.status < 600);
    },
  },
});

// Export class for custom instances
export { ApiClient };
export default apiClient;

