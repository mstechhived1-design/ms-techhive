import { apiClient } from '../client/apiClient';
import type { IService } from '../types/api.types';

export interface Product {
  _id: string;
  name: string;
  description: string;
  longDescription?: string;
  image: string;
  galleryImages?: string[];
  price?: number;
  currency?: 'USD' | 'EUR' | 'GBP' | 'INR' | 'AED';
  category: 'Featured Products' | 'Health Softwares' | 'Billing Software' | 'Coming Soon';
  features?: string[];
  tags?: string[];
  purchaseLink?: string;
  demoLink?: string;
  documentationLink?: string;
  featured: boolean;
  status: 'active' | 'inactive' | 'coming-soon';
  order: number;
  createdBy?: string | { _id: string; name: string; email: string };
  createdAt: string;
  updatedAt: string;
}

class ProductService implements IService {
  client = apiClient;
  private basePath = '/products';

  async getProducts(params?: { status?: string; featured?: boolean; category?: string }) {
    const response = await apiClient.get<Product[]>(this.basePath, { params });
    return response;
  }

  async getProduct(id: string) {
    const response = await apiClient.get<Product>(`${this.basePath}/${id}`);
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Product;
  }

  async createProduct(data: Partial<Product>) {
    const response = await apiClient.post<Product>(this.basePath, data, {
      requiresAuth: true,
    });
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Product;
  }

  async updateProduct(id: string, data: Partial<Product>) {
    const response = await apiClient.put<Product>(`${this.basePath}/${id}`, data, {
      requiresAuth: true,
    });
    if (response && response.data) {
      return response.data;
    }
    return response as unknown as Product;
  }

  async deleteProduct(id: string) {
    const response = await apiClient.delete<{ success: boolean; data: {} }>(
      `${this.basePath}/${id}`,
      { requiresAuth: true }
    );
    return response;
  }
}

export const productService = new ProductService();
export default productService;

