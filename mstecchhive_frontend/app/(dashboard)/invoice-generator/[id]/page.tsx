'use client';

import React, { useState, useEffect, useRef } from 'react';
import { invoiceService } from '@/lib/services/invoice.service';
import { Download, ArrowLeft, Printer, Loader2, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import InvoiceTemplate from '@/components/InvoiceTemplate';

// Dynamically import html2pdf to avoid SSR issues
const getHtml2Pdf = async () => {
  const html2pdf = (await import('html2pdf.js')).default;
  return html2pdf;
};

export default function ViewInvoicePage({ params }: { params: { id: string } }) {
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const res = await invoiceService.getInvoiceById(params.id);
        if (res.success && res.data) {
          setInvoice(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchInvoice();
  }, [params.id]);

  const handleDownloadPDF = async () => {
    if (!printRef.current) return;
    setGenerating(true);
    try {
      const html2pdf = await getHtml2Pdf();
      const opt = {
        margin: [8, 8, 8, 8] as [number, number, number, number],
        filename: `${invoice.invoiceNo || 'invoice'}.pdf`,
        image: { type: 'jpeg' as const, quality: 1 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as 'portrait' | 'landscape' }
      };
      await html2pdf().set(opt).from(printRef.current).save();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 3000);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Check console for details.');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center h-[calc(100vh-100px)] gap-4">
        <Loader2 className="animate-spin text-blue-600 h-10 w-10" />
        <p className="text-gray-400 text-sm font-medium animate-pulse">Loading invoice...</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold text-gray-700">Invoice not found</h2>
        <Link href="/invoice-generator" className="text-blue-600 hover:underline mt-4 inline-block">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-slate-100 via-blue-50 to-slate-100 min-h-[calc(100vh-64px)] py-10">
      {/* Top action bar */}
      <div className="max-w-[900px] mx-auto mb-6 flex justify-between items-center px-4">
        <Link
          href="/invoice-generator"
          className="flex items-center gap-2 text-gray-500 hover:text-blue-700 transition-all font-semibold group"
        >
          <span className="p-1.5 rounded-full bg-white shadow group-hover:bg-blue-50 transition">
            <ArrowLeft size={16} />
          </span>
          Back to Invoices
        </Link>

        <div className="flex gap-3 items-center">
          {/* Invoice No Badge */}
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow text-xs font-bold text-blue-800 border border-blue-100">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            {invoice.invoiceNo}
          </div>

          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm font-medium text-sm"
          >
            <Printer size={16} /> Print
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={generating}
            className={`flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-sm transition-all shadow-lg disabled:opacity-70
              ${downloaded
                ? 'bg-green-500 text-white shadow-green-200'
                : 'bg-gradient-to-r from-blue-600 to-blue-700 text-white hover:from-blue-700 hover:to-blue-800 shadow-blue-200'
              }`}
          >
            {generating
              ? <Loader2 size={16} className="animate-spin" />
              : downloaded
                ? <CheckCircle2 size={16} />
                : <Download size={16} />
            }
            {generating ? 'Generating...' : downloaded ? 'Downloaded!' : 'Download PDF'}
          </button>
        </div>
      </div>

      {/* Invoice Paper */}
      <div className="overflow-x-auto pb-16">
        <div
          ref={printRef}
          className="bg-white w-[800px] mx-auto shadow-2xl rounded-xl overflow-hidden"
          style={{ boxShadow: '0 25px 60px rgba(30,58,138,0.15), 0 8px 20px rgba(0,0,0,0.06)' }}
        >
          <InvoiceTemplate invoice={invoice} />
        </div>
      </div>
    </div>
  );
}
