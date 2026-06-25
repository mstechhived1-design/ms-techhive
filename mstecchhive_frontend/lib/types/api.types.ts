/**
 * Centralized API Types
 * All API-related type definitions for the integration system
 */

// Base API Response Structure
export interface BaseApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp?: string;
  [key: string]: unknown;
}

// API Error Response
export interface ApiErrorResponse {
  success: false;
  error: string;
  stack?: string;
  statusCode?: number;
  errors?: Record<string, string[]>;
}

// API Request Configuration
export interface ApiRequestConfig {
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  timeout?: number;
  requiresAuth?: boolean;
  retry?: boolean;
  retryCount?: number;
}

// API Client Configuration
export interface ApiClientConfig {
  baseURL: string;
  timeout: number;
  headers: Record<string, string>;
  withCredentials: boolean;
  retryConfig?: RetryConfig;
}

// Retry Configuration
export interface RetryConfig {
  retries: number;
  retryDelay: number;
  retryCondition?: (error: unknown) => boolean;
}

// HTTP Methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// Request Options
export interface RequestOptions extends ApiRequestConfig {
  method: HttpMethod;
  url: string;
  data?: unknown;
}

// Response Interceptor
export type ResponseInterceptor = (response: unknown) => unknown | Promise<unknown>;
export type ErrorInterceptor = (error: unknown) => unknown | Promise<unknown>;

// Request Interceptor
export type RequestInterceptor = (config: RequestOptions) => RequestOptions | Promise<RequestOptions>;

// API Client Interface
export interface IApiClient {
  get<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>>;
  post<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>>;
  put<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>>;
  patch<T>(url: string, data?: unknown, config?: ApiRequestConfig): Promise<BaseApiResponse<T>>;
  delete<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>>;
}

// Service Base Interface
export interface IService {
  client: IApiClient;
}

// Action Result
export interface ActionResult<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

// Pagination Types
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> extends BaseApiResponse<T[]> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Cache Configuration
export interface CacheConfig {
  enabled: boolean;
  ttl?: number; // Time to live in seconds
  key?: string;
}

// Request Metadata
export interface RequestMetadata {
  requestId: string;
  timestamp: number;
  duration?: number;
  retryCount?: number;
}

