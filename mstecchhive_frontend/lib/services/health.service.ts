/**
 * Health Check Service
 * Service for checking API health status
 */

import { apiClient } from '../client/apiClient';
import { ENDPOINTS } from '../types/endpoints.types';
import type { HealthEndpoints } from '../types/endpoints.types';
import { IService } from '../types/api.types';

class HealthService implements IService {
  public client = apiClient;

  /**
   * Check API health
   */
  async check(): Promise<HealthEndpoints['health']['response']> {
    const response = await this.client.get<HealthEndpoints['health']['response']>(
      ENDPOINTS.HEALTH.CHECK
    );
    return response as HealthEndpoints['health']['response'];
  }
}

// Export singleton instance
export const healthService = new HealthService();
export default healthService;

