import { apiClient } from '../client/apiClient';
import type { IService } from '../types/api.types';

export interface JobApplication {
  _id: string;
  job: string | { _id: string; title: string; department: string };
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string;
  resume?: {
    url: string;
    filename: string;
  };
  coverLetter?: string;
  portfolio?: string;
  linkedin?: string;
  status: 'pending' | 'reviewing' | 'shortlisted' | 'rejected' | 'hired';
  notes?: string;
  reviewedBy?: string | { _id: string; name: string; email: string };
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

class JobApplicationService implements IService {
  client = apiClient;
  private basePath = '/job-applications';

  async submitApplication(data: {
    job: string;
    applicantName: string;
    applicantEmail: string;
    applicantPhone?: string;
    resume?: { url: string; filename: string };
    coverLetter?: string;
    portfolio?: string;
    linkedin?: string;
  }) {
    const response = await apiClient.post<{ success: boolean; data: JobApplication }>(
      this.basePath,
      data
    );
    return response.data;
  }

  async getApplications(params?: { 
    job?: string; 
    status?: string; 
    page?: number; 
    limit?: number;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }) {
    const response = await apiClient.get<{
      success: boolean;
      count: number;
      total: number;
      pages: number;
      currentPage: number;
      data: JobApplication[];
    }>(this.basePath, { params, requiresAuth: true });
    // apiClient.get returns BaseApiResponse<T>, which is already the response object
    // So response is { success, count, total, pages, currentPage, data }
    return response;
  }

  async getApplication(id: string) {
    const response = await apiClient.get<JobApplication>(
      `${this.basePath}/${id}`
    );
    // apiClient.get returns BaseApiResponse<T>, so response is { success, data }
    // Return the data property which contains the JobApplication
    if (response && typeof response === 'object' && 'data' in response) {
      return response.data as JobApplication;
    }
    // Fallback: if response is already the JobApplication (shouldn't happen but handle it)
    return response as unknown as JobApplication;
  }

  async updateApplication(id: string, data: Partial<JobApplication>) {
    const response = await apiClient.put<JobApplication>(
      `${this.basePath}/${id}`,
      data
    );
    // apiClient.put returns BaseApiResponse<T>, so response is { success, data }
    if (response && typeof response === 'object' && 'data' in response) {
      return response.data as JobApplication;
    }
    return response as unknown as JobApplication;
  }

  async deleteApplication(id: string) {
    const response = await apiClient.delete<{}>(
      `${this.basePath}/${id}`,
      { requiresAuth: true }
    );
    // apiClient.delete returns BaseApiResponse<T>, which is { success, data }
    // So response is { success: boolean, data: {} }
    return response;
  }

  async clearAllApplications() {
    const response = await apiClient.delete<{ message: string; data: { deletedCount: number } }>(
      `${this.basePath}/clear-all`,
      { requiresAuth: true }
    );
    // Backend returns { success: true, message: string, data: { deletedCount: number } }
    // apiClient.delete returns the backend response directly (BaseApiResponse<T>)
    // So response is { success: boolean, message: string, data: { deletedCount: number } }
    return response as unknown as { success: boolean; message: string; data: { deletedCount: number } };
  }

  async checkEligibility(email: string, jobId: string) {
    const response = await apiClient.post<{
      success: boolean;
      canApply: boolean;
      applicantId?: string;
      isNewApplicant?: boolean;
      isPreviousApplicant?: boolean;
      totalApplications?: number;
      reason?: string;
      previousApplicationDate?: string;
      canReapplyDate?: string;
      daysRemaining?: number;
      error?: string;
    }>(`${this.basePath}/check-eligibility`, { email, jobId });
    return response;
  }
}

export const jobApplicationService = new JobApplicationService();
export default jobApplicationService;

