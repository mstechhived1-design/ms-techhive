/**
 * Socket.io URL Configuration Utility
 * Provides consistent socket URL resolution across the application
 */

import { env } from '../config/env';

/**
 * Get the socket URL from environment variables
 * Uses the same base URL as the API client but without the /api path
 * 
 * IMPORTANT: Socket.IO is disabled in production/serverless environments
 * because Vercel serverless functions don't support persistent connections.
 * 
 * Priority:
 * 1. NEXT_PUBLIC_SOCKET_URL (explicit socket URL)
 * 2. NEXT_PUBLIC_API_URL without /api suffix
 * 3. NEXT_PUBLIC_BACKEND_URL
 * 4. Default: http://localhost:5001 (development only)
 * 
 * @returns The socket server URL (empty string in production/serverless)
 */
export function getSocketUrl(): string {
  // Check if we're in production/serverless
  const isBrowser = typeof window !== 'undefined';
  const isProduction = isBrowser && window.location.hostname !== 'localhost';
  const isVercelDomain = isBrowser && 
    (window.location.hostname.includes('.vercel.app') || 
     window.location.hostname.includes('.vercel.sh'));
  
  // Disable Socket.IO in production/serverless (not supported by Vercel serverless)
  if (isProduction || isVercelDomain) {
    return '';
  }
  
  // Check for explicit socket URL first (development only)
  if (env.socketUrl && env.socketUrl.trim() !== '' && !env.socketUrl.includes('localhost')) {
    return env.socketUrl;
  }

  // Get API URL from centralized config
  const apiUrl = env.apiUrl;
  
  // Remove /api suffix if present to get base URL
  let baseUrl = apiUrl.replace(/\/api\/?$/, '');
  
  // Default to localhost:5001 in development
  if (!baseUrl || baseUrl.trim().length === 0 || baseUrl.includes('localhost')) {
    return 'http://localhost:5001';
  }

  return baseUrl;
}

/**
 * Normalize socket URL based on current page protocol
 * Converts http:// to https:// if page is served over HTTPS
 * 
 * @param socketUrl The socket URL to normalize
 * @returns Normalized socket URL
 */
export function normalizeSocketUrl(socketUrl: string): string {
  if (typeof window === 'undefined') {
    return socketUrl;
  }

  // Use HTTPS when the page is served over HTTPS to avoid mixed-content issues
  if (window.location.protocol === 'https:') {
    return socketUrl.replace(/^http:/, 'https:');
  }

  return socketUrl;
}

