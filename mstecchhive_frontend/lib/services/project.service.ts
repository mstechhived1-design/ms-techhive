import { apiClient } from '../client/apiClient';
import type { IService } from '../types/api.types';

export interface Project {
  _id: string;
  title: string;
  description: string;
  longDescription?: string;
  image: string;
  category: 'Innovation' | 'Software' | 'Automation' | 'AI/ML' | 'Web Development' | 'Mobile App' | 'Other';
  technologies?: string[];
  featured: boolean;
  status: 'active' | 'archived' | 'draft';
  link?: string;
  githubLink?: string;
  order: number;
  createdBy?: string | { _id: string; name: string; email: string };
  createdAt: string;
  updatedAt: string;
}

class ProjectService implements IService {
  client = apiClient;
  private basePath = '/projects';

  async getProjects(params?: { status?: string; featured?: boolean; category?: string }) {
    try {
      return await apiClient.get<Project[]>(this.basePath, { params });
    } catch (error: any) {
      // Handle 404 as empty array (no projects found is valid)
      if (error?.statusCode === 404) {
        return {
          success: true,
          data: [] as Project[],
          message: 'No projects found',
        };
      }
      // Re-throw other errors
      throw error;
    }
  }

  async getProject(id: string) {
    const response = await apiClient.get<Project>(`${this.basePath}/${id}`);
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Project;
  }

  async createProject(data: Partial<Project>) {
    const response = await apiClient.post<Project>(this.basePath, data);
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Project;
  }

  async updateProject(id: string, data: Partial<Project>) {
    const response = await apiClient.put<Project>(`${this.basePath}/${id}`, data);
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Project;
  }

  async deleteProject(id: string) {
    return await apiClient.delete(`${this.basePath}/${id}`);
  }
}


export const projectService = new ProjectService();
export default projectService;

