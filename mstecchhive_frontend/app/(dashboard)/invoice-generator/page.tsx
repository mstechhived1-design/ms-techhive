'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { invoiceService } from '@/lib/services/invoice.service';
import { Plus, Settings, FileText, Trash2, Eye } from 'lucide-react';

export default function InvoiceGeneratorDashboard() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await invoiceService.getAllInvoices();
      if (res.success) {
        setInvoices(res.data as any[]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this invoice?')) {
      try {
        await invoiceService.deleteInvoice(id);
        fetchInvoices();
      } catch (err) {
        console.error(err);
      }
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Invoice Generator</h1>
          <p className="text-gray-500 mt-1">Manage and create dynamic invoices</p>
        </div>
        <div className="flex gap-4">
          <Link 
            href="/invoice-generator/settings"
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
          >
            <Settings size={18} />
            Settings
          </Link>
          <Link 
            href="/invoice-generator/create"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-lg shadow-blue-200"
          >
            <Plus size={18} />
            Create Invoice
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
                <th className="p-4 font-medium">Invoice No</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium">Client</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">
                    <FileText className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p>No invoices found. Create one to get started.</p>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv._id} className="border-b border-gray-50 hover:bg-gray-50/50 transition">
                    <td className="p-4 font-medium text-blue-600">{inv.invoiceNo}</td>
                    <td className="p-4 text-gray-600">
                      {new Date(inv.invoiceDate).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-gray-800">
                      {inv.buyerDetails?.hospitalName || inv.buyerDetails?.contactPerson || 'N/A'}
                    </td>
                    <td className="p-4 font-semibold text-gray-800">
                      ₹{inv.grandTotal?.toLocaleString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium
                        ${inv.status === 'PAID' ? 'bg-green-100 text-green-700' : 
                          inv.status === 'DRAFT' ? 'bg-gray-100 text-gray-700' : 
                          'bg-yellow-100 text-yellow-700'}`}>
                        {inv.status || 'DRAFT'}
                      </span>
                    </td>
                    <td className="p-4 flex justify-end gap-2">
                      <Link 
                        href={`/invoice-generator/${inv._id}`}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="View & Print"
                      >
                        <Eye size={18} />
                      </Link>
                      <button 
                        onClick={() => handleDelete(inv._id)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
