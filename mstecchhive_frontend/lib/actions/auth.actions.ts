/**
 * Authentication Actions
 * Client-side actions for authentication operations
 */

'use client';

import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { AuthEndpoints } from '../types/endpoints.types';
import { ActionResult } from '../types/api.types';

/**
 * Register a new user
 */
export async function registerAction(
  data: AuthEndpoints['register']['request']
): Promise<ActionResult<AuthEndpoints['register']['response']>> {
  try {
    const response = await apiClient.post<AuthEndpoints['register']['response']>(
      ENDPOINTS.AUTH.REGISTER,
      data
    );

    if (response.success && 'token' in response) {
      // Store token and user data
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', response.token as string);
        localStorage.setItem('user', JSON.stringify(response.data));
      }

      return {
        success: true,
        data: response as unknown as AuthEndpoints['register']['response'],
      };
    }

    return {
      success: false,
      error: response.error || 'Registration failed',
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      success: false,
      error: err.message || 'Registration failed',
    };
  }
}

/**
 * Login user
 */
export async function loginAction(
  credentials: AuthEndpoints['login']['request']
): Promise<ActionResult<AuthEndpoints['login']['response']>> {
  try {
    const response = await apiClient.post<AuthEndpoints['login']['response']>(
      ENDPOINTS.AUTH.LOGIN,
      credentials
    );

    if (response.success && 'token' in response) {
      // Store token and user data
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', response.token as string);
        localStorage.setItem('user', JSON.stringify(response.data));
      }

      return {
        success: true,
        data: response as unknown as AuthEndpoints['login']['response'],
      };
    }

    return {
      success: false,
      error: response.error || 'Login failed',
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      success: false,
      error: err.message || 'Login failed',
    };
  }
}

/**
 * Get current user
 */
export async function getMeAction(): Promise<ActionResult<AuthEndpoints['me']['response']>> {
  try {
    const response = await apiClient.get<AuthEndpoints['me']['response']>(
      ENDPOINTS.AUTH.ME
    );

    if (response.success) {
      return {
        success: true,
        data: response as unknown as AuthEndpoints['me']['response'],
      };
    }

    return {
      success: false,
      error: response.error || 'Failed to get user',
    };
  } catch (error: unknown) {
    const err = error as Error;
    return {
      success: false,
      error: err.message || 'Failed to get user',
    };
  }
}

/**
 * Logout user
 */
export async function logoutAction(): Promise<ActionResult> {
  try {
    await apiClient.get(ENDPOINTS.AUTH.LOGOUT);

    // Clear local storage
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }

    return {
      success: true,
    };
  } catch (error: unknown) {
    // Clear local storage even on error
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }

    return {
      success: true, // Still return success as we cleared local storage
    };
  }
}

