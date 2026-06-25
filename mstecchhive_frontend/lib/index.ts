/**
 * Centralized Integration System
 * Main entry point for the integration library
 */

// Client
export { apiClient, ApiClient } from './client/apiClient';

// Server
export { serverApi } from './server/serverApi';

// Services
export * from './services';

// Actions
export * from './actions';

// Types
export * from './types/api.types';
export * from './types/endpoints.types';

// Utils
export * from './utils';

// Legacy API (for backward compatibility)
export { default as api } from './client/apiClient';

