import { apiClient } from '../client/apiClient';

export interface InvoiceItem {
  sNo: number;
  description: string;
  duration: number;
  durationUnit: string;
  unitPrice: number;
  discount: number;
  gstRate: number;
  amount: number;
  _id?: string;
}

export interface InvoiceSettings {
  defaultSellerDetails: any;
  defaultBankDetails: any;
  defaultUpiDetails: any;
  defaultNotes: string[];
  defaultTermsAndConditions: string[];
}

class InvoiceService {
  private readonly baseUrl = '/api/invoices';

  async getAllInvoices() {
    return apiClient.get(this.baseUrl);
  }

  async getInvoiceById(id: string) {
    return apiClient.get(`${this.baseUrl}/${id}`);
  }

  async createInvoice(data: any) {
    return apiClient.post(this.baseUrl, data);
  }

  async updateInvoice(id: string, data: any) {
    return apiClient.put(`${this.baseUrl}/${id}`, data);
  }

  async deleteInvoice(id: string) {
    return apiClient.delete(`${this.baseUrl}/${id}`);
  }

  async getSettings(): Promise<any> {
    return apiClient.get(`${this.baseUrl}/settings/current`);
  }

  async updateSettings(data: any): Promise<any> {
    return apiClient.put(`${this.baseUrl}/settings/current`, data);
  }
}

export const invoiceService = new InvoiceService();
