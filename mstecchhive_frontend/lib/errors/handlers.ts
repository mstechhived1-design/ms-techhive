/**
 * Error Handling Utilities
 * Custom error classes and handlers for consistent error management
 */

// ============================================
// Custom Error Classes
// ============================================

export class AppError extends Error {
  constructor(
    message: string,
    public code?: string,
    public statusCode?: number,
    public details?: any
  ) {
    super(message);
    this.name = 'AppError';
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, ValidationError.prototype);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 'AUTH_ERROR', 401);
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'You do not have permission to perform this action') {
    super(message, 'AUTHORIZATION_ERROR', 403);
    this.name = 'AuthorizationError';
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 'NOT_FOUND_ERROR', 404);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class NetworkError extends AppError {
  constructor(message: string = 'Network request failed') {
    super(message, 'NETWORK_ERROR', 0);
    this.name = 'NetworkError';
    Object.setPrototypeOf(this, NetworkError.prototype);
  }
}

export class ServerError extends AppError {
  constructor(message: string = 'Internal server error') {
    super(message, 'SERVER_ERROR', 500);
    this.name = 'ServerError';
    Object.setPrototypeOf(this, ServerError.prototype);
  }
}

// ============================================
// Error Response Type
// ============================================

export interface ErrorResponse {
  message: string;
  code?: string;
  statusCode?: number;
  details?: any;
  timestamp?: string;
}

// ============================================
// Error Handler Function
// ============================================

export function handleError(error: unknown): ErrorResponse {
  // Log error to console in development
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', error);
  }

  // Handle custom AppError instances
  if (error instanceof AppError) {
    return {
      message: error.message,
      code: error.code,
      statusCode: error.statusCode,
      details: error.details,
      timestamp: new Date().toISOString(),
    };
  }

  // Handle Axios errors
  if (isAxiosError(error)) {
    const axiosError = error as any;
    const statusCode = axiosError.response?.status || 0;
    const message =
      axiosError.response?.data?.message ||
      axiosError.response?.data?.error ||
      axiosError.message ||
      'Request failed';

    return {
      message,
      code: 'API_ERROR',
      statusCode,
      details: axiosError.response?.data,
      timestamp: new Date().toISOString(),
    };
  }

  // Handle Zod validation errors
  if (error && typeof error === 'object' && 'issues' in error) {
    const zodError = error as any;
    const details = zodError.issues?.map((issue: any) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));

    return {
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      statusCode: 400,
      details,
      timestamp: new Date().toISOString(),
    };
  }

  // Handle standard Error instances
  if (error instanceof Error) {
    return {
      message: error.message || 'An unexpected error occurred',
      code: 'UNKNOWN_ERROR',
      statusCode: 500,
      timestamp: new Date().toISOString(),
    };
  }

  // Handle unknown errors
  return {
    message: 'An unexpected error occurred',
    code: 'UNKNOWN_ERROR',
    statusCode: 500,
    timestamp: new Date().toISOString(),
  };
}

// Helper to check if error is Axios error
function isAxiosError(error: any): boolean {
  return error && error.isAxiosError === true;
}

// ============================================
// User-Friendly Error Messages
// ============================================

export function getUserFriendlyMessage(error: unknown): string {
  const errorResponse = handleError(error);

  // Map status codes to user-friendly messages
  const statusMessages: Record<number, string> = {
    400: 'Please check your input and try again.',
    401: 'You need to be logged in to perform this action.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested resource was not found.',
    409: 'This operation conflicts with existing data.',
    429: 'Too many requests. Please try again later.',
    500: 'Something went wrong on our end. Please try again later.',
    503: 'Service temporarily unavailable. Please try again later.',
  };

  // Return specific message or fallback to generic
  if (errorResponse.statusCode && statusMessages[errorResponse.statusCode]) {
    return statusMessages[errorResponse.statusCode];
  }

  return errorResponse.message || 'An error occurred. Please try again.';
}

// ============================================
// Error Logger (for production monitoring)
// ============================================

export interface ErrorLogEntry {
  message: string;
  code?: string;
  statusCode?: number;
  stack?: string;
  timestamp: string;
  context?: any;
}

export function logError(error: unknown, context?: any): void {
  const errorResponse = handleError(error);
  
  const logEntry: ErrorLogEntry = {
    message: errorResponse.message,
    code: errorResponse.code,
    statusCode: errorResponse.statusCode,
    timestamp: new Date().toISOString(),
    context,
  };

  // Add stack trace in development
  if (process.env.NODE_ENV === 'development' && error instanceof Error) {
    logEntry.stack = error.stack;
  }

  // In production, you would send this to your error tracking service
  // e.g., Sentry, LogRocket, etc.
  console.error('[Error Log]', logEntry);

  // TODO: Send to error tracking service
  // sendToErrorTracking(logEntry);
}

// ============================================
// Async Error Handler Wrapper
// ============================================

/**
 * Wraps async functions to handle errors consistently
 * @param fn Async function to wrap
 * @returns Wrapped function that handles errors
 */
export function withErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T
): (...args: Parameters<T>) => Promise<ReturnType<T> | ErrorResponse> {
  return async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      logError(error, { function: fn.name, args });
      throw error; // Re-throw to let caller handle it
    }
  };
}

// ============================================
// Retry Logic
// ============================================

export interface RetryOptions {
  maxAttempts?: number;
  delay?: number;
  backoff?: boolean;
  shouldRetry?: (error: unknown) => boolean;
}

const DEFAULT_RETRY_OPTIONS: Required<RetryOptions> = {
  maxAttempts: 3,
  delay: 1000,
  backoff: true,
  shouldRetry: (error: unknown) => {
    // Retry on network errors or 5xx server errors
    const errorResponse = handleError(error);
    return (
      errorResponse.code === 'NETWORK_ERROR' ||
      (errorResponse.statusCode !== undefined && errorResponse.statusCode >= 500)
    );
  },
};

/**
 * Retries an async function with exponential backoff
 * @param fn Async function to retry
 * @param options Retry options
 * @returns Promise that resolves with function result or rejects with final error
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_RETRY_OPTIONS, ...options };
  let lastError: unknown;

  for (let attempt = 1; attempt <= opts.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Check if we should retry
      if (attempt < opts.maxAttempts && opts.shouldRetry(error)) {
        const delay = opts.backoff ? opts.delay * attempt : opts.delay;
        console.log(`Retry attempt ${attempt}/${opts.maxAttempts} after ${delay}ms`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        break;
      }
    }
  }

  throw lastError;
}

// ============================================
// Safe Async Execution
// ============================================

export type Result<T, E = Error> = 
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Safely executes an async function and returns a result object
 * instead of throwing errors
 * @param fn Async function to execute
 * @returns Result object with success/failure
 */
export async function safeAsync<T>(
  fn: () => Promise<T>
): Promise<Result<T, ErrorResponse>> {
  try {
    const data = await fn();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: handleError(error) };
  }
}
