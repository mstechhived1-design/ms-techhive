import { apiClient } from '../client/apiClient';
import type { IService } from '../types/api.types';

export interface Department {
  _id: string;
  name: string;
  description?: string;
  head?: {
    _id: string;
    name: string;
    email: string;
  };
  employeeCount: number;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

class DepartmentService implements IService {
  client = apiClient;
  private basePath = '/departments';

  async getDepartments(params?: { status?: string }) {
    return apiClient.get<Department[]>(this.basePath, { params });
  }

  async getDepartment(id: string) {
    return apiClient.get<Department>(`${this.basePath}/${id}`);
  }

  async createDepartment(data: Partial<Department>) {
    return apiClient.post<Department>(this.basePath, data, { requiresAuth: true });
  }

  async updateDepartment(id: string, data: Partial<Department>) {
    return apiClient.put<Department>(`${this.basePath}/${id}`, data, { requiresAuth: true });
  }

  async deleteDepartment(id: string) {
    return apiClient.delete(`${this.basePath}/${id}`, { requiresAuth: true });
  }
}

export const departmentService = new DepartmentService();
export default departmentService;
