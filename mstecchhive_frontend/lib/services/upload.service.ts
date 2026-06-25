import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { UploadEndpoints } from '../types/endpoints.types';
import { logger } from '@/utils/logger';

class UploadService {
  async uploadImage(file: File): Promise<UploadEndpoints['uploadImage']['response']> {
    const formData = new FormData();
    formData.append('image', file);

    logger.debug('Uploading image:', {
      name: file.name,
      type: file.type,
      size: file.size,
    });

    const response = await apiClient.post<UploadEndpoints['uploadImage']['response']>(
      ENDPOINTS.UPLOAD.IMAGE,
      formData,
      {
        timeout: 120000, // 120 seconds (2 minutes) timeout for image uploads
        // Don't set Content-Type header - let the browser set it with boundary
      }
    );

    return response as unknown as UploadEndpoints['uploadImage']['response'];
  }

  async uploadDocument(file: File): Promise<{ success: boolean; data: { url: string; publicId: string } }> {
    const formData = new FormData();
    formData.append('file', file);

    logger.debug('Uploading document:', {
      name: file.name,
      type: file.type,
      size: file.size,
    });

    const response = await apiClient.post<{ success: boolean; data: { url: string; publicId: string } }>(
      '/upload/document',
      formData,
      {
        // Don't set Content-Type header - let the browser set it with boundary
        // headers: {
        //   'Content-Type': 'multipart/form-data',
        // },
      }
    );

    return response as unknown as { success: boolean; data: { url: string; publicId: string } };
  }

  /**
   * Helper method to match the signature expected by some components
   * Wrapper around uploadImage
   */
  async uploadFile(file: File, folder?: string): Promise<{ url: string }> {
    const response = await this.uploadImage(file);
    return { url: response.data.url };
  }
}

export const uploadService = new UploadService();
export default uploadService;
