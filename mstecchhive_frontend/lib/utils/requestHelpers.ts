/**
 * Request Helper Utilities
 * Utility functions for API requests
 */

import { ApiRequestConfig, PaginationParams } from '../types/api.types';

/**
 * Build query string from params
 */
export function buildQueryString(params: Record<string, any>): string {
  const searchParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      if (Array.isArray(value)) {
        value.forEach((item) => searchParams.append(key, String(item)));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });

  return searchParams.toString();
}

/**
 * Build pagination params
 */
export function buildPaginationParams(params: PaginationParams): Record<string, string> {
  const queryParams: Record<string, string> = {};

  if (params.page !== undefined) {
    queryParams.page = String(params.page);
  }
  if (params.limit !== undefined) {
    queryParams.limit = String(params.limit);
  }
  if (params.sortBy) {
    queryParams.sortBy = params.sortBy;
  }
  if (params.sortOrder) {
    queryParams.sortOrder = params.sortOrder;
  }

  return queryParams;
}

/**
 * Create request config with default options
 */
export function createRequestConfig(
  config?: Partial<ApiRequestConfig>
): ApiRequestConfig {
  return {
    requiresAuth: true,
    retry: false,
    ...config,
  };
}

/**
 * Generate request ID for tracking
 */
export function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: any): boolean {
  return (
    !error.response &&
    (error.code === 'ECONNABORTED' || error.message?.includes('Network'))
  );
}

/**
 * Check if error is a server error (5xx)
 */
export function isServerError(error: any): boolean {
  const status = error.response?.status || error.statusCode;
  return status >= 500 && status < 600;
}

/**
 * Check if error is a client error (4xx)
 */
export function isClientError(error: any): boolean {
  const status = error.response?.status || error.statusCode;
  return status >= 400 && status < 500;
}

/**
 * Extract error message from error object
 */
export function extractErrorMessage(error: any): string {
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message) {
    return error.message;
  }
  return 'An unknown error occurred';
}

