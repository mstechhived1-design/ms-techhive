/**
 * Server-Side API Client
 * For use in Next.js Server Components, Server Actions, and API Routes
 */

import { cookies, headers } from 'next/headers';
import { ApiClient } from '../client/apiClient';
import { BaseApiResponse, ApiRequestConfig } from '../types/api.types';
import { env } from '../config/env';

class ServerApiClient {
  private client: ApiClient;

  constructor() {
    this.client = new ApiClient({
      baseURL: env.apiUrl,
    });

    // Add server-side request interceptor to include cookies/headers
    this.client.addRequestInterceptor(async (config) => {
      // Get cookies from Next.js
      const cookieStore = await cookies();
      const token = cookieStore.get('token')?.value;

      // Get headers from Next.js
      const headersList = await headers();
      const forwardedFor = headersList.get('x-forwarded-for');
      const userAgent = headersList.get('user-agent');

      // Add auth token from cookies
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      // Forward relevant headers
      if (forwardedFor && config.headers) {
        config.headers['x-forwarded-for'] = forwardedFor;
      }
      if (userAgent && config.headers) {
        config.headers['user-agent'] = userAgent;
      }

      return config;
    });
  }

  async get<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    return this.client.get<T>(url, config);
  }

  async post<T>(url: string, data?: any, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    return this.client.post<T>(url, data, config);
  }

  async put<T>(url: string, data?: any, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    return this.client.put<T>(url, data, config);
  }

  async patch<T>(url: string, data?: any, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    return this.client.patch<T>(url, data, config);
  }

  async delete<T>(url: string, config?: ApiRequestConfig): Promise<BaseApiResponse<T>> {
    return this.client.delete<T>(url, config);
  }
}

// Export singleton instance for server-side use
export const serverApi = new ServerApiClient();
export default serverApi;

