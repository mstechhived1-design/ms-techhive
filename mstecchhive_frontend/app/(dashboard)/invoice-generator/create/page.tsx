'use client';

import React, { useState, useEffect } from 'react';
import { invoiceService } from '@/lib/services/invoice.service';
import { Save, ArrowLeft, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import InvoiceTemplate from '@/components/InvoiceTemplate';

export default function CreateInvoicePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [invoice, setInvoice] = useState<any>({
    invoiceNo: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    invoiceTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    gstType: 'INTRA-STATE (Seller & Buyer in Andhra Pradesh) - SGST + CGST Applied',
    sellerDetails: {},
    buyerDetails: { hospitalName: '', contactPerson: '', address: '', phone: '', email: '', gstNo: '' },
    items: [{ sNo: 1, description: '', duration: 1, durationUnit: 'Year', unitPrice: 0, discount: 0, amount: 0 }],
    subtotal: 0,
    grandTotal: 0,
    amountInWords: '',
    termsAndConditions: [],
    notes: [],
    bankDetailsSnapshot: {},
    upiDetailsSnapshot: {},
    status: 'DRAFT'
  });

  useEffect(() => {
    fetchDefaults();
  }, []);

  const fetchDefaults = async () => {
    try {
      const res = await invoiceService.getSettings();
      if (res.success && res.data) {
        const s = res.data;
        // Generate an Invoice Number automatically
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        const prefix = s.defaultSellerDetails?.invoicePrefix || 'INV-';
        const newInvNo = `${prefix}${new Date().getDate().toString().padStart(2, '0')}${(new Date().getMonth()+1).toString().padStart(2, '0')}-${randomNum}`;
        
        setInvoice((prev: any) => ({
          ...prev,
          invoiceNo: newInvNo,
          sellerDetails: s.defaultSellerDetails || {},
          bankDetailsSnapshot: s.defaultBankDetails || {},
          upiDetailsSnapshot: s.defaultUpiDetails || {},
          termsAndConditions: s.defaultTermsAndConditions || [],
          notes: s.defaultNotes || [],
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Convert numbers to words (Basic implementation for Indian numbering)
  const numberToWords = (num: number) => {
    if (num === 0) return 'ZERO RUPEES ONLY';
    const a = ['','ONE ','TWO ','THREE ','FOUR ', 'FIVE ','SIX ','SEVEN ','EIGHT ','NINE ','TEN ','ELEVEN ','TWELVE ','THIRTEEN ','FOURTEEN ','FIFTEEN ','SIXTEEN ','SEVENTEEN ','EIGHTEEN ','NINETEEN '];
    const b = ['', '', 'TWENTY','THIRTY','FORTY','FIFTY', 'SIXTY','SEVENTY','EIGHTY','NINETY'];
    const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += (Number(n[1]) != 0) ? (a[Number(n[1])] || b[Number(n[1][0])] + ' ' + a[Number(n[1][1])]) + 'CRORE ' : '';
    str += (Number(n[2]) != 0) ? (a[Number(n[2])] || b[Number(n[2][0])] + ' ' + a[Number(n[2][1])]) + 'LAKH ' : '';
    str += (Number(n[3]) != 0) ? (a[Number(n[3])] || b[Number(n[3][0])] + ' ' + a[Number(n[3][1])]) + 'THOUSAND ' : '';
    str += (Number(n[4]) != 0) ? (a[Number(n[4])] || b[Number(n[4][0])] + ' ' + a[Number(n[4][1])]) + 'HUNDRED ' : '';
    str += (Number(n[5]) != 0) ? ((str != '') ? 'AND ' : '') + (a[Number(n[5])] || b[Number(n[5][0])] + ' ' + a[Number(n[5][1])]) : '';
    return str.trim() + ' RUPEES ONLY';
  };

  const calculateTotals = (items: any[]) => {
    let total = 0;
    items.forEach(item => { total += (Number(item.amount) || 0); });
    setInvoice((prev: any) => ({
      ...prev,
      items,
      subtotal: total,
      grandTotal: total,
      amountInWords: numberToWords(total)
    }));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...invoice.items];
    newItems[index] = { ...newItems[index], [field]: value };
    // Auto calculate amount for the row
    if (field === 'unitPrice' || field === 'duration' || field === 'discount') {
      const p = Number(newItems[index].unitPrice) || 0;
      const d = Number(newItems[index].duration) || 1;
      const disc = Number(newItems[index].discount) || 0;
      newItems[index].amount = (p * d) - disc;
    }
    calculateTotals(newItems);
  };

  const addItem = () => {
    const newItems = [...invoice.items, { sNo: invoice.items.length + 1, description: '', duration: 1, durationUnit: 'Year', unitPrice: 0, discount: 0, amount: 0 }];
    calculateTotals(newItems);
  };

  const removeItem = (index: number) => {
    const newItems = invoice.items.filter((_: any, i: number) => i !== index);
    newItems.forEach((item: any, i: number) => item.sNo = i + 1);
    calculateTotals(newItems);
  };

  const handleSave = async (status: string) => {
    setSaving(true);
    try {
      const dataToSave = { ...invoice, status };
      const res = await invoiceService.createInvoice(dataToSave);
      if (res.success) {
        router.push(`/invoice-generator/${(res.data as any)._id}`);
      }
    } catch (err) {
      console.error(err);
      alert('Failed to save invoice');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-12 text-center text-gray-500">Loading editor...</div>;

  return (
    <div className="flex h-[calc(100vh-64px)] overflow-hidden bg-gray-50">
      {/* LEFT: FORM */}
      <div className="w-1/2 overflow-y-auto border-r border-gray-200 bg-white p-6 custom-scrollbar">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/invoice-generator" className="p-2 hover:bg-gray-100 rounded-full">
            <ArrowLeft size={20} className="text-gray-600" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-800">Create Invoice</h1>
        </div>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 border p-4 rounded-xl">
            <div>
              <label className="text-xs text-gray-500">Invoice No</label>
              <input type="text" className="w-full p-2 border rounded" value={invoice.invoiceNo} onChange={e => setInvoice({...invoice, invoiceNo: e.target.value})} />
            </div>
            <div>
              <label className="text-xs text-gray-500">Invoice Date</label>
              <input type="date" className="w-full p-2 border rounded" value={invoice.invoiceDate} onChange={e => setInvoice({...invoice, invoiceDate: e.target.value})} />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-gray-500">GST Type Header Text</label>
              <input type="text" className="w-full p-2 border rounded" value={invoice.gstType} onChange={e => setInvoice({...invoice, gstType: e.target.value})} />
            </div>
          </div>

          <div className="border p-4 rounded-xl">
            <h3 className="font-semibold text-gray-700 mb-3">Bill To (Buyer)</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500">Client/Hospital Name</label>
                <input type="text" className="w-full p-2 border rounded" value={invoice.buyerDetails.hospitalName} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, hospitalName: e.target.value}})} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Contact Person</label>
                <input type="text" className="w-full p-2 border rounded" value={invoice.buyerDetails.contactPerson} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, contactPerson: e.target.value}})} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Phone</label>
                <input type="text" className="w-full p-2 border rounded" value={invoice.buyerDetails.phone} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, phone: e.target.value}})} />
              </div>
              <div>
                <label className="text-xs text-gray-500">Email</label>
                <input type="text" className="w-full p-2 border rounded" value={invoice.buyerDetails.email} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, email: e.target.value}})} />
              </div>
              <div>
                <label className="text-xs text-gray-500">GSTIN</label>
                <input type="text" className="w-full p-2 border rounded uppercase" value={invoice.buyerDetails.gstNo} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, gstNo: e.target.value}})} />
              </div>
              <div className="col-span-2">
                <label className="text-xs text-gray-500">Address</label>
                <textarea className="w-full p-2 border rounded" rows={2} value={invoice.buyerDetails.address} onChange={e => setInvoice({...invoice, buyerDetails: {...invoice.buyerDetails, address: e.target.value}})} />
              </div>
            </div>
          </div>

          <div className="border p-4 rounded-xl">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-gray-700">Items</h3>
              <button onClick={addItem} className="text-blue-600 text-sm flex items-center gap-1 hover:underline"><Plus size={14} /> Add Row</button>
            </div>
            
            {invoice.items.map((item: any, index: number) => (
              <div key={index} className="flex gap-2 items-end mb-3 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <label className="text-xs text-gray-500">Description</label>
                  <input type="text" className="w-full p-2 border rounded text-sm" value={item.description} onChange={e => handleItemChange(index, 'description', e.target.value)} />
                </div>
                <div className="w-20">
                  <label className="text-xs text-gray-500">Duration</label>
                  <input type="number" className="w-full p-2 border rounded text-sm" value={item.duration} onChange={e => handleItemChange(index, 'duration', e.target.value)} />
                </div>
                <div className="w-24">
                  <label className="text-xs text-gray-500">Unit (e.g. Year)</label>
                  <input type="text" className="w-full p-2 border rounded text-sm" value={item.durationUnit} onChange={e => handleItemChange(index, 'durationUnit', e.target.value)} />
                </div>
                <div className="w-24">
                  <label className="text-xs text-gray-500">Price</label>
                  <input type="number" className="w-full p-2 border rounded text-sm" value={item.unitPrice} onChange={e => handleItemChange(index, 'unitPrice', e.target.value)} />
                </div>
                <div className="w-20">
                  <label className="text-xs text-gray-500">Disc.</label>
                  <input type="number" className="w-full p-2 border rounded text-sm" value={item.discount} onChange={e => handleItemChange(index, 'discount', e.target.value)} />
                </div>
                <div className="w-24 font-bold text-gray-700 p-2 text-right">
                  ₹{item.amount.toLocaleString()}
                </div>
                {invoice.items.length > 1 && (
                  <button onClick={() => removeItem(index)} className="p-2 text-red-500 hover:bg-red-100 rounded mb-1">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
            <div className="text-right font-bold text-lg text-gray-800 mt-4 border-t pt-2">
              Total: ₹{invoice.grandTotal.toLocaleString()}
            </div>
          </div>
          
          <div className="flex gap-4">
            <button 
              onClick={() => handleSave('DRAFT')} 
              disabled={saving}
              className="flex-1 py-3 bg-gray-200 text-gray-800 font-semibold rounded-xl hover:bg-gray-300 transition"
            >
              Save as Draft
            </button>
            <button 
              onClick={() => handleSave('PENDING')} 
              disabled={saving}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200"
            >
              <Save size={18} />
              Save & Generate
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT: LIVE PREVIEW */}
      <div className="w-1/2 overflow-y-auto bg-gradient-to-br from-slate-200 via-blue-50 to-slate-200 p-6 custom-scrollbar">
        <div className="text-xs text-blue-700 font-semibold tracking-widest uppercase text-center mb-3 opacity-60">Live Preview</div>
        <div className="bg-white w-full max-w-[780px] mx-auto shadow-2xl rounded-xl overflow-hidden"
          style={{ boxShadow: '0 20px 50px rgba(30,58,138,0.12), 0 6px 16px rgba(0,0,0,0.06)' }}>
          <InvoiceTemplate invoice={invoice} />
        </div>
      </div>
    </div>
  );
}
