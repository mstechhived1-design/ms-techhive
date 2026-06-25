/**
 * Authentication Service
 * Service layer for authentication operations using the centralized API client
 */

import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { AuthEndpoints } from '../types/endpoints.types';
import { IService } from '../types/api.types';

class AuthService implements IService {
  public client = apiClient;

  /**
   * Register a new user
   */
  async register(data: AuthEndpoints['register']['request']): Promise<AuthEndpoints['register']['response']> {
    const response = await this.client.post<AuthEndpoints['register']['response']>(
      ENDPOINTS.AUTH.REGISTER,
      data
    );
    return response as unknown as AuthEndpoints['register']['response'];
  }

  /**
   * Login user
   */
  async login(credentials: AuthEndpoints['login']['request']): Promise<AuthEndpoints['login']['response']> {
    const response = await this.client.post<AuthEndpoints['login']['response']>(
      ENDPOINTS.AUTH.LOGIN,
      credentials
    );
    return response as unknown as AuthEndpoints['login']['response'];
  }

  /**
   * Get current authenticated user
   */
  async getMe(): Promise<AuthEndpoints['me']['response']> {
    const response = await this.client.get<AuthEndpoints['me']['response']>(
      ENDPOINTS.AUTH.ME,
      { requiresAuth: true }
    );
    return response as unknown as AuthEndpoints['me']['response'];
  }

  /**
   * Logout user
   */
  async logout(): Promise<AuthEndpoints['logout']['response']> {
    const response = await this.client.get<AuthEndpoints['logout']['response']>(
      ENDPOINTS.AUTH.LOGOUT,
      { requiresAuth: true }
    );
    return response as unknown as AuthEndpoints['logout']['response'];
  }

  /**
   * Change password
   */
  async changePassword(data: AuthEndpoints['changePassword']['request']): Promise<AuthEndpoints['changePassword']['response']> {
    const response = await this.client.put<AuthEndpoints['changePassword']['response']>(
      ENDPOINTS.AUTH.CHANGE_PASSWORD,
      data,
      { requiresAuth: true }
    );
    return response as unknown as AuthEndpoints['changePassword']['response'];
  }
}

// Export singleton instance
export const authService = new AuthService();
export default authService;

