/**
 * Employee Service
 * Service layer for employee operations using the centralized API client
 */

import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { EmployeeEndpoints } from '../types/endpoints.types';
import { IService } from '../types/api.types';
import type { Employee, CreateEmployeeData } from '@/types/employee.types';

class EmployeeService implements IService {
  public client = apiClient;

  /**
   * Get all employees
   */
  async getEmployees(): Promise<Employee[]> {
    const response = await this.client.get<EmployeeEndpoints['getEmployees']['response']>(
      ENDPOINTS.EMPLOYEES.LIST,
      { requiresAuth: true }
    );
    return (response as unknown as EmployeeEndpoints['getEmployees']['response']).data!;
  }

  /**
   * Get employee by empId
   */
  async getEmployeeByEmpId(empId: string): Promise<Employee> {
    const response = await this.client.get<EmployeeEndpoints['getEmployee']['response']>(
      ENDPOINTS.EMPLOYEES.BY_EMPID(empId),
      { requiresAuth: false }
    );
    return (response as unknown as EmployeeEndpoints['getEmployee']['response']).data!;
  }

  /**
   * Get employee by MongoDB _id
   */
  async getEmployeeById(id: string): Promise<Employee> {
    const response = await this.client.get<EmployeeEndpoints['getEmployee']['response']>(
      ENDPOINTS.EMPLOYEES.BY_ID(id),
      { requiresAuth: true }
    );
    return (response as unknown as EmployeeEndpoints['getEmployee']['response']).data!;
  }

  /**
   * Create new employee
   */
  async createEmployee(data: CreateEmployeeData): Promise<Employee> {
    const response = await this.client.post<EmployeeEndpoints['createEmployee']['response']>(
      ENDPOINTS.EMPLOYEES.LIST,
      data,
      { requiresAuth: true }
    );
    return (response as unknown as EmployeeEndpoints['createEmployee']['response']).data!;
  }

  /**
   * Update employee
   */
  async updateEmployee(id: string, data: Partial<CreateEmployeeData>): Promise<Employee> {
    const response = await this.client.put<EmployeeEndpoints['updateEmployee']['response']>(
      ENDPOINTS.EMPLOYEES.BY_ID(id),
      data,
      { requiresAuth: true }
    );
    return (response as unknown as EmployeeEndpoints['updateEmployee']['response']).data!;
  }

  /**
   * Delete employee
   */
  async deleteEmployee(id: string): Promise<void> {
    await this.client.delete<EmployeeEndpoints['deleteEmployee']['response']>(
      ENDPOINTS.EMPLOYEES.BY_ID(id),
      { requiresAuth: true }
    );
  }

  /**
   * Admin: Reset employee password
   */
  async adminResetPassword(id: string, newPassword: string): Promise<{ message: string; generatedPassword: string }> {
    const response = await this.client.post<EmployeeEndpoints['adminResetPassword']['response']>(
      ENDPOINTS.EMPLOYEES.RESET_PASSWORD(id),
      { newPassword },
      { requiresAuth: true }
    );
    const result = response as unknown as EmployeeEndpoints['adminResetPassword']['response'];
    return {
      message: result.message,
      generatedPassword: result.generatedPassword,
    };
  }

  /**
   * Admin: Get all active password reset OTPs
   */
  async getPasswordResetOTPs(): Promise<Array<{
    empId: string;
    name: string;
    email: string;
    otp: string;
    expiresAt: string;
  }>> {
    const response = await this.client.get<EmployeeEndpoints['getPasswordResetOTPs']['response']>(
      ENDPOINTS.EMPLOYEES.PASSWORD_RESET_OTPS,
      { requiresAuth: true }
    );
    return (response as unknown as EmployeeEndpoints['getPasswordResetOTPs']['response']).data;
  }
}

// Export singleton instance
export const employeeService = new EmployeeService();
export default employeeService;


