'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { invoiceService } from '@/lib/services/invoice.service';
import { uploadService } from '@/lib/services/upload.service';
import { Save, Image as ImageIcon, CheckCircle, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function InvoiceSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  
  const [settings, setSettings] = useState<any>({
    defaultSellerDetails: {
      companyName: '', tagline: '', address: '', email: '', phone: '',
      logoUrl: '', signatureUrl: '', sealUrl: '', invoicePrefix: 'INV-', brandTitle: ''
    },
    defaultBankDetails: { bankName: '', accountNo: '', ifscCode: '', accountHolder: '' },
    defaultUpiDetails: { upiId: '' },
    defaultNotes: [''],
    defaultTermsAndConditions: ['']
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await invoiceService.getSettings();
      if (res.success && res.data) {
        setSettings((prev: any) => ({ ...prev, ...res.data }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSuccess(false);
    try {
      await invoiceService.updateSettings(settings);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (section: string, field: string, value: string) => {
    setSettings((prev: any) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const handleArrayChange = (field: 'defaultNotes' | 'defaultTermsAndConditions', index: number, value: string) => {
    const newArr = [...settings[field]];
    newArr[index] = value;
    setSettings((prev: any) => ({ ...prev, [field]: newArr }));
  };

  const addArrayItem = (field: 'defaultNotes' | 'defaultTermsAndConditions') => {
    setSettings((prev: any) => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeArrayItem = (field: 'defaultNotes' | 'defaultTermsAndConditions', index: number) => {
    const newArr = settings[field].filter((_: any, i: number) => i !== index);
    setSettings((prev: any) => ({ ...prev, [field]: newArr }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    if (!e.target.files || e.target.files.length === 0) return;
    try {
      const file = e.target.files[0];
      const res = await uploadService.uploadImage(file);
      handleChange('defaultSellerDetails', field, res.data.url);
    } catch (err) {
      console.error('Upload failed', err);
      alert('Failed to upload image');
    }
  };

  if (loading) return <div className="p-12 text-center text-gray-500">Loading settings...</div>;

  return (
    <div className="p-6 max-w-5xl mx-auto pb-24">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/invoice-generator" className="p-2 hover:bg-gray-100 rounded-full transition">
          <ArrowLeft size={24} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Invoice Settings</h1>
          <p className="text-gray-500 mt-1">Configure default company, bank, and invoice details</p>
        </div>
      </div>

      <div className="space-y-8">
        {/* Company Details */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Company Details (Seller)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.companyName} onChange={e => handleChange('defaultSellerDetails', 'companyName', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tagline</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.tagline} onChange={e => handleChange('defaultSellerDetails', 'tagline', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Brand Title (e.g. Software Solutions)</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.brandTitle} onChange={e => handleChange('defaultSellerDetails', 'brandTitle', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.email} onChange={e => handleChange('defaultSellerDetails', 'email', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.phone} onChange={e => handleChange('defaultSellerDetails', 'phone', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Prefix</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultSellerDetails.invoicePrefix} onChange={e => handleChange('defaultSellerDetails', 'invoicePrefix', e.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <textarea className="w-full p-2 border rounded-lg" rows={2} value={settings.defaultSellerDetails.address} onChange={e => handleChange('defaultSellerDetails', 'address', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Branding & Images */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Branding & Signatures</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Company Logo</label>
              {settings.defaultSellerDetails.logoUrl && <Image src={settings.defaultSellerDetails.logoUrl} alt="Logo" width={120} height={64} className="h-16 object-contain border p-1 rounded bg-gray-50" />}
              <label className="cursor-pointer flex items-center justify-center gap-2 border-2 border-dashed p-3 rounded-lg hover:bg-gray-50 transition">
                <ImageIcon size={16} /> <span className="text-sm">Upload Logo</span>
                <input type="file" className="hidden" accept="image/*" onChange={e => handleImageUpload(e, 'logoUrl')} />
              </label>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Authorized Signatory</label>
              {settings.defaultSellerDetails.signatureUrl && <Image src={settings.defaultSellerDetails.signatureUrl} alt="Signature" width={120} height={64} className="h-16 object-contain border p-1 rounded bg-gray-50" />}
              <label className="cursor-pointer flex items-center justify-center gap-2 border-2 border-dashed p-3 rounded-lg hover:bg-gray-50 transition">
                <ImageIcon size={16} /> <span className="text-sm">Upload Signature</span>
                <input type="file" className="hidden" accept="image/*" onChange={e => handleImageUpload(e, 'signatureUrl')} />
              </label>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-700">Company Seal</label>
              {settings.defaultSellerDetails.sealUrl && <Image src={settings.defaultSellerDetails.sealUrl} alt="Seal" width={64} height={64} className="h-16 object-contain border p-1 rounded bg-gray-50" />}
              <label className="cursor-pointer flex items-center justify-center gap-2 border-2 border-dashed p-3 rounded-lg hover:bg-gray-50 transition">
                <ImageIcon size={16} /> <span className="text-sm">Upload Seal</span>
                <input type="file" className="hidden" accept="image/*" onChange={e => handleImageUpload(e, 'sealUrl')} />
              </label>
            </div>
          </div>
        </div>

        {/* Bank & UPI */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Payment Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultBankDetails.bankName} onChange={e => handleChange('defaultBankDetails', 'bankName', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account Holder Name</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultBankDetails.accountHolder} onChange={e => handleChange('defaultBankDetails', 'accountHolder', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Account No.</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultBankDetails.accountNo} onChange={e => handleChange('defaultBankDetails', 'accountNo', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IFSC Code</label>
              <input type="text" className="w-full p-2 border rounded-lg" value={settings.defaultBankDetails.ifscCode} onChange={e => handleChange('defaultBankDetails', 'ifscCode', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">UPI ID</label>
            <input type="text" className="w-full p-2 border rounded-lg max-w-md" value={settings.defaultUpiDetails.upiId} onChange={e => handleChange('defaultUpiDetails', 'upiId', e.target.value)} />
          </div>
        </div>

        {/* Notes & Terms */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-semibold text-gray-800 mb-4 border-b pb-2">Default Notes & Terms</h2>
          
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Invoice Notes (appear below total)</label>
            {settings.defaultNotes.map((note: string, idx: number) => (
              <div key={idx} className="flex gap-2 mb-2">
                <input type="text" className="flex-1 p-2 border rounded-lg text-sm" value={note} onChange={e => handleArrayChange('defaultNotes', idx, e.target.value)} placeholder={`Note ${idx + 1}`} />
                <button onClick={() => removeArrayItem('defaultNotes', idx)} className="px-3 py-2 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition">X</button>
              </div>
            ))}
            <button onClick={() => addArrayItem('defaultNotes')} className="text-sm text-blue-600 hover:underline mt-1">+ Add Note</button>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Terms & Conditions</label>
            {settings.defaultTermsAndConditions.map((term: string, idx: number) => (
              <div key={idx} className="flex gap-2 mb-2">
                <textarea className="flex-1 p-2 border rounded-lg text-sm" rows={2} value={term} onChange={e => handleArrayChange('defaultTermsAndConditions', idx, e.target.value)} placeholder={`Term ${idx + 1}`} />
                <button onClick={() => removeArrayItem('defaultTermsAndConditions', idx)} className="px-3 py-2 text-red-500 bg-red-50 rounded-lg hover:bg-red-100 transition">X</button>
              </div>
            ))}
            <button onClick={() => addArrayItem('defaultTermsAndConditions')} className="text-sm text-blue-600 hover:underline mt-1">+ Add Term</button>
          </div>
        </div>
      </div>

      {/* Floating Save Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t flex justify-center items-center gap-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-10">
        {success && <span className="text-green-600 flex items-center gap-1 font-medium"><CheckCircle size={18} /> Settings saved!</span>}
        <button 
          onClick={handleSave} 
          disabled={saving}
          className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition shadow-lg shadow-blue-200 disabled:opacity-70"
        >
          {saving ? <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" /> : <Save size={20} />}
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
