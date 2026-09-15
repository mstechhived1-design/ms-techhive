/**
 * Environment Configuration
 * Centralized access to environment variables with type safety
 * 
 * IMPORTANT: In Next.js, only variables prefixed with NEXT_PUBLIC_ are exposed to the browser.
 * For server-side only variables, use regular process.env without NEXT_PUBLIC_ prefix.
 */

// Get environment variable with fallback
const getEnv = (key: string, fallback: string = ''): string => {
  // In Next.js, environment variables are replaced at build time
  // So we need to check both server and client side
  const value = process.env[key] || fallback;
  
  // Debug logging (only in browser)
  if (typeof window !== 'undefined' && key.startsWith('NEXT_PUBLIC_')) {
    // Check if the value is actually set (not just the fallback)
    const isSet = process.env[key] !== undefined && process.env[key] !== '';
    if (!isSet && key === 'NEXT_PUBLIC_API_URL') {
      console.warn(`⚠️ ${key} is not set. Using fallback:`, fallback);
    }
  }
  
  return value;
};

// Determine API URL based on environment
export const getApiUrl = (): string => {
  // Check if we're in browser and what the hostname is
  const isBrowser = typeof window !== 'undefined';
  let hostname = '';
  if (isBrowser) {
    hostname = window.location.hostname;
  }
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.') || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname);
  const isVercelDomain = hostname.includes('.vercel.app') || hostname.includes('.vercel.sh');
  const isProduction = !isLocalhost && (isBrowser || process.env.NODE_ENV === 'production');
  
  // DEVELOPMENT: Always use localhost backend when running locally
  if (isLocalhost) {
    // In development, ignore NEXT_PUBLIC_API_URL if it points to production
    const explicitApiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (explicitApiUrl && (explicitApiUrl.includes('localhost') || explicitApiUrl.includes('127.0.0.1'))) {
      if (isBrowser && hostname && hostname !== 'localhost' && hostname !== '127.0.0.1') {
        return explicitApiUrl.replace(/localhost|127\.0\.0\.1/, hostname);
      }
      return explicitApiUrl;
    }
    // Always use backend on the same host in development
    // This allows mobile devices on the same network to connect correctly
    const port = '5001';
    return isBrowser && hostname ? `http://${hostname}:${port}/api` : `http://localhost:${port}/api`;
  }
  
  // PRODUCTION: Use production backend URL
  if (isProduction) {
    const isVercel = !!process.env.VERCEL;
    const explicitApiUrl = process.env.NEXT_PUBLIC_API_URL;

    // Allow localhost if we are NOT on Vercel (e.g. local build/test)
    if (!isVercel && explicitApiUrl && explicitApiUrl.includes('localhost')) {
      console.warn('⚠️ production build detected but using localhost API (acceptable for local testing).');
      return explicitApiUrl;
    }

    // Priority 1: Explicit NEXT_PUBLIC_API_URL (must be set in Vercel)
    if (explicitApiUrl && explicitApiUrl.trim() !== '' && !explicitApiUrl.includes('localhost')) {
      return explicitApiUrl;
    }
    
    // Priority 2: Construct from NEXT_PUBLIC_BACKEND_URL
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (backendUrl && backendUrl.trim() !== '' && !backendUrl.includes('localhost')) {
      const cleanUrl = backendUrl.replace(/\/$/, '');
      return `${cleanUrl}/api`;
    }
    
    // Priority 3: Try to infer from Vercel domain (fallback)
    if (isVercelDomain) {
      const frontendUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || (isBrowser ? window.location.origin : '');
      if (frontendUrl && frontendUrl.includes('.vercel.app')) {
        // Try common naming patterns
        const possibleBackendUrls = [
          `https://mstechhive-backend.vercel.app`, // Your actual backend URL
          frontendUrl.replace('-frontend', '-backend'),
          frontendUrl.replace('frontend', 'backend'),
        ];
        
        for (const url of possibleBackendUrls) {
          if (url && !url.includes('localhost')) {
            console.warn('⚠️ Using inferred backend URL. Please set NEXT_PUBLIC_API_URL in Vercel:', url);
            return `${url}/api`;
          }
        }
      }
    }
    
    // Error if production URL not configured (Only if actually on Vercel or truly unknown environment)
    console.error('❌ CRITICAL: API URL not configured for production!');
    console.error('Current hostname:', hostname || 'server');
    console.error('NEXT_PUBLIC_API_URL:', explicitApiUrl || 'NOT SET');
    console.error('NEXT_PUBLIC_BACKEND_URL:', backendUrl || 'NOT SET');
    console.error('');
    console.error('🔧 SOLUTION:');
    console.error('1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables');
    console.error('2. Add: NEXT_PUBLIC_API_URL=https://mstechhive-backend.vercel.app/api');
    console.error('3. Redeploy your frontend (environment variables are baked in at build time)');
    
    // Don't use localhost in production - return empty or show error
    if (explicitApiUrl && explicitApiUrl.includes('localhost')) {
      console.error('❌ NEXT_PUBLIC_API_URL is set to localhost in production!');
      console.error('Please set NEXT_PUBLIC_API_URL to your Vercel backend URL');
    }
  }
  
  // Last resort fallback (shouldn't reach here)
  return 'http://localhost:5001/api';
};

// Determine Frontend URL based on environment
const getFrontendUrl = (): string => {
  const explicitUrl = getEnv('NEXT_PUBLIC_FRONTEND_URL');
  if (explicitUrl) {
    return explicitUrl;
  }

  // In Vercel, use VERCEL_URL
  if (typeof window !== 'undefined' && window.location) {
    return window.location.origin;
  }

  // Default fallback
  return 'http://localhost:3000';
};

// Environment configuration
export const env = {
  // API Configuration
  apiUrl: getApiUrl(),
  
  // Frontend URL
  frontendUrl: getFrontendUrl(),
  
  // Environment
  nodeEnv: getEnv('NODE_ENV', 'development'),
  isDevelopment: typeof window !== 'undefined'
    ? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.') || window.location.hostname.startsWith('10.'))
    : getEnv('NODE_ENV', 'development') === 'development',
  isProduction: typeof window !== 'undefined'
    ? !(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.') || window.location.hostname.startsWith('10.'))
    : getEnv('NODE_ENV', 'development') === 'production',
  isVercel: typeof process !== 'undefined' && !!process.env.VERCEL,
  
  // Socket.IO (if needed)
  socketUrl: getEnv('NEXT_PUBLIC_SOCKET_URL', ''),
  
  // Feature Flags
  enableAnalytics: getEnv('NEXT_PUBLIC_ENABLE_ANALYTICS', 'false') === 'true',
  enableDebug: getEnv('NEXT_PUBLIC_ENABLE_DEBUG', 'false') === 'true',
} as const;

// Validate required environment variables
export const validateEnv = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  if (!env.apiUrl) {
    errors.push('NEXT_PUBLIC_API_URL is required');
  }
  
  if (!env.frontendUrl) {
    errors.push('NEXT_PUBLIC_FRONTEND_URL is required');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
};

// Log environment configuration (always log in browser for debugging)
if (typeof window !== 'undefined') {
  const hostname = window.location.hostname;
  const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.') || hostname.startsWith('10.') || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname);
  
  const envInfo = {
    apiUrl: env.apiUrl,
    frontendUrl: env.frontendUrl,
    nodeEnv: env.nodeEnv,
    isProduction: env.isProduction,
    hostname: hostname,
    // Show what env vars are actually available (these are replaced at build time)
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || 'NOT SET',
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || 'NOT SET',
    NEXT_PUBLIC_FRONTEND_URL: process.env.NEXT_PUBLIC_FRONTEND_URL || 'NOT SET',
  };
  
  if (isLocalhost) {
    console.log('🔧 Development Environment:', envInfo);
    console.log('📍 Using local backend: http://localhost:5001/api');
    if (envInfo.NEXT_PUBLIC_API_URL !== 'NOT SET' && envInfo.NEXT_PUBLIC_API_URL.includes('vercel.app')) {
      console.warn('⚠️ NOTE: NEXT_PUBLIC_API_URL is set to production URL, but using localhost backend in development');
    }
  } else {
    // In production, always log and warn if localhost
    if (env.apiUrl.includes('localhost')) {
      console.error('❌ CRITICAL ERROR: API URL is localhost in production!');
      console.error('Environment Info:', envInfo);
      console.error('');
      console.error('🔧 FIX: Set NEXT_PUBLIC_API_URL in Vercel and redeploy');
    } else {
      console.log('✅ Production Environment:', envInfo);
      console.log('📍 Using production backend:', env.apiUrl);
    }
  }
}

export default env;

