import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { EmployeeAuthEndpoints } from '../types/endpoints.types';
import type { Employee, ThemePreferences } from '@/types/employee.types';

class EmployeeAuthService {
  async login(
    credentials: EmployeeAuthEndpoints['login']['request']
  ): Promise<EmployeeAuthEndpoints['login']['response']> {
    const response = await apiClient.post<EmployeeAuthEndpoints['login']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.LOGIN,
      credentials
    );

    const loginResponse = response as unknown as EmployeeAuthEndpoints['login']['response'];
    if (loginResponse.success && loginResponse.token) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('employeeToken', loginResponse.token);
        localStorage.setItem('employee', JSON.stringify(loginResponse.data));
      }
    }

    return loginResponse;
  }

  async getMe(): Promise<EmployeeAuthEndpoints['me']['response']> {
    const response = await apiClient.get<EmployeeAuthEndpoints['me']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.ME
    );
    return response as unknown as EmployeeAuthEndpoints['me']['response'];
  }

  async updateProfile(
    data: EmployeeAuthEndpoints['updateProfile']['request']
  ): Promise<EmployeeAuthEndpoints['updateProfile']['response']> {
    const response = await apiClient.put<EmployeeAuthEndpoints['updateProfile']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.UPDATE_PROFILE,
      data
    );
    return response as unknown as EmployeeAuthEndpoints['updateProfile']['response'];
  }

  async changePassword(
    data: EmployeeAuthEndpoints['changePassword']['request']
  ): Promise<EmployeeAuthEndpoints['changePassword']['response']> {
    const response = await apiClient.put<EmployeeAuthEndpoints['changePassword']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.CHANGE_PASSWORD,
      data
    );
    return response as unknown as EmployeeAuthEndpoints['changePassword']['response'];
  }

  logout(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('employeeToken');
      localStorage.removeItem('employee');
    }
  }

  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<EmployeeAuthEndpoints['forgotPassword']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.FORGOT_PASSWORD,
      { email }
    );
    return response as unknown as EmployeeAuthEndpoints['forgotPassword']['response'];
  }

  async verifyOTP(email: string, otp: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<EmployeeAuthEndpoints['verifyOTP']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.VERIFY_OTP,
      { email, otp }
    );
    return response as unknown as EmployeeAuthEndpoints['verifyOTP']['response'];
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const response = await apiClient.post<EmployeeAuthEndpoints['resetPassword']['response']>(
      ENDPOINTS.EMPLOYEE_AUTH.RESET_PASSWORD,
      { email, otp, newPassword }
    );
    return response as unknown as EmployeeAuthEndpoints['resetPassword']['response'];
  }
}

export const employeeAuthService = new EmployeeAuthService();
export default employeeAuthService;


