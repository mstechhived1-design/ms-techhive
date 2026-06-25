import { apiClient } from '../client/apiClient';
import { cacheManager } from '../utils/cache';
import type { IService } from '../types/api.types';

export interface Job {
  _id: string;
  title: string;
  department: string;
  location: string;
  type: 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
  description: string;
  requirements: string[];
  responsibilities: string[];
  salary?: {
    min?: number;
    max?: number;
    currency?: string;
  };
  status: 'active' | 'closed' | 'draft';
  postedBy: string;
  applicationDeadline?: string;
  views: number;
  applicationsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface JobStats {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  pendingApplications: number;
  jobsByDepartment: Array<{ _id: string; count: number }>;
}

class JobService implements IService {
  client = apiClient;
  private basePath = '/jobs';

  async getJobs(params?: { status?: string; department?: string; type?: string }) {
    const cacheKey = `jobs_${JSON.stringify(params || {})}`;

    // Check cache first
    const cached = cacheManager.get<Job[]>(cacheKey);
    if (cached) {
      return { data: cached, status: 200, statusText: 'OK' };
    }

    // Fetch from API
    const response = await apiClient.get<Job[]>(this.basePath, { params });

    // Cache the result for 5 minutes
    if (response.data) {
      cacheManager.set(cacheKey, response.data, 300);
    }

    return response;
  }

  async getJob(id: string) {
    const cacheKey = `job_${id}`;

    // Check cache first
    const cached = cacheManager.get<Job>(cacheKey);
    if (cached) {
      return { data: cached, status: 200, statusText: 'OK' };
    }

    // Fetch from API
    const response = await apiClient.get<Job>(`${this.basePath}/${id}`);

    // Cache the result for 10 minutes (individual jobs change less frequently)
    if (response.data) {
      cacheManager.set(cacheKey, response.data, 600);
    }

    return response;
  }

  async createJob(data: Partial<Job>) {
    return apiClient.post<Job>(this.basePath, data, { requiresAuth: true });
  }

  async updateJob(id: string, data: Partial<Job>) {
    return apiClient.put<Job>(`${this.basePath}/${id}`, data, { requiresAuth: true });
  }

  async deleteJob(id: string) {
    return apiClient.delete(`${this.basePath}/${id}`, { requiresAuth: true });
  }

  async getStats() {
    const response = await apiClient.get<JobStats>(`${this.basePath}/stats/overview`);
    return response.data;
  }
}

export const jobService = new JobService();
export default jobService;

