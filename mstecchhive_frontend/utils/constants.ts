// API Configuration
// Import from centralized config
import { env } from '@/lib/config/env';

export const API_BASE_URL = env.apiUrl;

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'token',
  USER: 'user',
} as const;

// Routes
export const ROUTES = {
  HOME: '/',
  LOGIN: '/mstechhive/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
} as const;

