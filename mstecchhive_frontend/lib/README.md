# Centralized Integration System

A comprehensive, type-safe API integration system for the frontend application.

## Architecture Overview

The integration system is organized into several key components:

```
lib/
├── client/           # Client-side API client
├── server/           # Server-side API client (for Next.js Server Components)
├── services/         # Service layer (business logic)
├── actions/          # Client actions (for React components)
├── types/            # TypeScript type definitions
└── utils/            # Utility functions
```

## Core Components

### 1. Client (`lib/client/apiClient.ts`)

The main API client for client-side requests. Features:
- Automatic token injection
- Request/response interceptors
- Retry logic with configurable conditions
- Error handling
- Type-safe requests

**Usage:**
```typescript
import { apiClient } from '@/lib';

// GET request
const response = await apiClient.get<User>('/users/123');

// POST request
const response = await apiClient.post<CreateUserResponse>('/users', userData);

// With retry
const response = await apiClient.get('/data', { retry: true });
```

### 2. Server (`lib/server/serverApi.ts`)

Server-side API client for Next.js Server Components and Server Actions. Features:
- Automatic cookie handling
- Header forwarding
- Server-side token management

**Usage:**
```typescript
import { serverApi } from '@/lib';

// In Server Component or Server Action
const response = await serverApi.get<User>('/auth/me');
```

### 3. Services (`lib/services/`)

Service layer that encapsulates business logic and API calls. Each service implements the `IService` interface.

**Available Services:**
- `authService` - Authentication operations
- `healthService` - Health check operations

**Usage:**
```typescript
import { authService } from '@/lib/services';

// Register user
const response = await authService.register({
  name: 'John Doe',
  email: 'john@example.com',
  password: 'password123'
});

// Login
const response = await authService.login({
  email: 'john@example.com',
  password: 'password123'
});
```

### 4. Actions (`lib/actions/`)

Client-side actions that handle API calls and state management. Actions return `ActionResult` with success/error handling.

**Available Actions:**
- `registerAction` - Register new user
- `loginAction` - Login user
- `getMeAction` - Get current user
- `logoutAction` - Logout user

**Usage:**
```typescript
import { loginAction } from '@/lib/actions';

const result = await loginAction({
  email: 'john@example.com',
  password: 'password123'
});

if (result.success) {
  // Handle success
  console.log(result.data);
} else {
  // Handle error
  console.error(result.error);
}
```

### 5. Types (`lib/types/`)

Comprehensive TypeScript type definitions:

- **`api.types.ts`** - Core API types (BaseApiResponse, ApiErrorResponse, etc.)
- **`endpoints.types.ts`** - Endpoint-specific request/response types

**Usage:**
```typescript
import type { BaseApiResponse, ActionResult } from '@/lib/types';
import type { AuthEndpoints } from '@/lib/types/endpoints.types';
```

### 6. Utils (`lib/utils/`)

Utility functions for common operations:

- **`requestHelpers.ts`** - Query string building, pagination, error checking
- **`cache.ts`** - In-memory cache manager

**Usage:**
```typescript
import { buildQueryString, extractErrorMessage, cacheManager } from '@/lib/utils';

// Build query string
const query = buildQueryString({ page: 1, limit: 10 });

// Extract error message
const message = extractErrorMessage(error);

// Cache management
cacheManager.set('key', data, 300); // Cache for 5 minutes
const cached = cacheManager.get('key');
```

## Configuration

### Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

### Client Configuration

The API client can be configured with custom settings:

```typescript
import { ApiClient } from '@/lib/client/apiClient';

const customClient = new ApiClient({
  baseURL: 'https://api.example.com',
  timeout: 60000,
  retryConfig: {
    retries: 5,
    retryDelay: 2000,
    retryCondition: (error) => error.response?.status >= 500
  }
});
```

## Adding New Services

1. **Create service file** in `lib/services/`:
```typescript
import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import { IService } from '../types/api.types';

class MyService implements IService {
  public client = apiClient;

  async getData(): Promise<DataResponse> {
    const response = await this.client.get<DataResponse>('/data');
    return response as DataResponse;
  }
}

export const myService = new MyService();
```

2. **Add to services index** (`lib/services/index.ts`):
```typescript
export { myService } from './my.service';
```

3. **Add endpoint types** to `lib/types/endpoints.types.ts`:
```typescript
export interface MyEndpoints {
  getData: {
    request: never;
    response: {
      success: boolean;
      data: DataType;
    };
  };
}
```

## Adding New Actions

1. **Create action file** in `lib/actions/`:
```typescript
'use client';

import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import { ActionResult } from '../types/api.types';

export async function myAction(
  data: MyRequest
): Promise<ActionResult<MyResponse>> {
  try {
    const response = await apiClient.post<MyResponse>(
      ENDPOINTS.MY.ENDPOINT,
      data
    );

    if (response.success) {
      return {
        success: true,
        data: response as any,
      };
    }

    return {
      success: false,
      error: response.error || 'Action failed',
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Action failed',
    };
  }
}
```

2. **Export from actions index** (`lib/actions/index.ts`)

## Error Handling

The system provides comprehensive error handling:

```typescript
import { isNetworkError, isServerError, extractErrorMessage } from '@/lib/utils';

try {
  const response = await apiClient.get('/data');
} catch (error) {
  if (isNetworkError(error)) {
    // Handle network error
  } else if (isServerError(error)) {
    // Handle server error
  }
  
  const message = extractErrorMessage(error);
  console.error(message);
}
```

## Interceptors

Add custom interceptors for request/response/error handling:

```typescript
import { apiClient } from '@/lib';

// Request interceptor
apiClient.addRequestInterceptor(async (config) => {
  // Modify request config
  config.headers['X-Custom-Header'] = 'value';
  return config;
});

// Response interceptor
apiClient.addResponseInterceptor(async (response) => {
  // Modify response
  return response;
});

// Error interceptor
apiClient.addErrorInterceptor(async (error) => {
  // Handle error
  return error;
});
```

## Caching

Use the cache manager for API response caching:

```typescript
import { cacheManager } from '@/lib/utils';

// Check cache first
const cached = cacheManager.get<Data>('users');
if (cached) {
  return cached;
}

// Fetch and cache
const response = await apiClient.get('/users');
cacheManager.set('users', response.data, 300); // Cache for 5 minutes
```

## Best Practices

1. **Use services for business logic** - Keep API calls in services
2. **Use actions for component integration** - Actions handle state management
3. **Type everything** - Use TypeScript types from `lib/types/`
4. **Handle errors gracefully** - Use error utilities from `lib/utils/`
5. **Use server API for Server Components** - Use `serverApi` in Server Components
6. **Cache when appropriate** - Use cache manager for frequently accessed data

## Migration from Old System

The old `api.ts` and `services/authService.ts` are still available for backward compatibility but are deprecated. To migrate:

**Old:**
```typescript
import api from '@/lib/api';
import { authService } from '@/lib/services/authService';
```

**New:**
```typescript
import { apiClient, authService } from '@/lib';
// or
import { apiClient } from '@/lib/client/apiClient';
import { authService } from '@/lib/services';
```

