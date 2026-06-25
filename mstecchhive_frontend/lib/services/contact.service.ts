import { apiClient } from '../client/apiClient';
import type { IService } from '../types/api.types';

export interface ContactSubmission {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived';
  repliedBy?: string | { _id: string; name: string; email: string };
  repliedAt?: string;
  replyMessage?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactStats {
  total: number;
  new: number;
  read: number;
  replied: number;
  recentSubmissions: number;
}

class ContactService implements IService {
  client = apiClient;
  private basePath = '/contact';

  async submitContact(data: {
    name: string;
    email: string;
    phone?: string;
    company?: string;
    subject: string;
    message: string;
  }) {
    return apiClient.post<ContactSubmission>(this.basePath, data);
  }

  async getSubmissions(params?: { status?: string; page?: number; limit?: number }) {
    return apiClient.get<ContactSubmission[]>(this.basePath, { params });
  }

  async getSubmission(id: string) {
    const response = await apiClient.get<ContactSubmission>(`${this.basePath}/${id}`);
    return response.data;
  }

  async updateSubmission(id: string, data: Partial<ContactSubmission>) {
    const response = await apiClient.put<ContactSubmission>(`${this.basePath}/${id}`, data);
    return response.data;
  }

  async deleteSubmission(id: string) {
    return apiClient.delete<{}>(`${this.basePath}/${id}`);
  }

  async getStats() {
    const response = await apiClient.get<ContactStats>(`${this.basePath}/stats/overview`);
    return response.data;
  }
}

export const contactService = new ContactService();
export default contactService;

