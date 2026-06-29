import React, { useState, useEffect, useRef } from 'react';
import CustomToast from '../ui/CustomToast';
import { getHighAccuracyPosition } from '@/lib/utils/location';

interface AdminCompanyDetailsProps {
  token: string;
  backendUrl: string;
}

const FIELD_LIMITS: Record<string, number> = {
  doorNumber: 100,
  street: 100,
  landmark: 100,
  city: 50,
  district: 50,
  state: 50,
  pincode: 6,
  companyPhone: 12,
  companyEmail: 100,
  latitude: 20,
  longitude: 20,
  maxDistance: 6,
};

export default function AdminCompanyDetails({ token, backendUrl }: AdminCompanyDetailsProps) {
  const [formData, setFormData] = useState({
    doorNumber: '',
    landmark: '',
    street: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    latitude: '',
    longitude: '',
    maxDistance: 200,
    companyPhone: '',
    companyEmail: '',
    companyLogo: '',
    companyStamp: '',
    salaryCycleStartDate: '',
    salaryCycleEndDate: '',
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const validateField = (name: string, value: string): string => {
    if (name === 'doorNumber' && !value.trim()) return 'Door number is required';
    if (name === 'street' && !value.trim()) return 'Street is required';
    if (name === 'city' && !value.trim()) return 'City is required';
    if (name === 'district' && !value.trim()) return 'District is required';
    if (name === 'state' && !value.trim()) return 'State is required';

    if (name === 'companyPhone') {
      if (!value) return 'Company phone number is required';
      const phoneRegex = /^(\+?\d{1,3})?\d{10,12}$/;
      const cleanValue = value.replace(/[\s-]/g, '');
      if (!phoneRegex.test(cleanValue)) {
        return 'Enter a valid phone number (10 to 12 digits)';
      }
    }
    if (name === 'companyEmail') {
      if (!value) return 'Company email is required';
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        return 'Enter a valid email address';
      }
    }
    if (name === 'pincode') {
      if (!value) return 'Pincode is required';
      const pincodeRegex = /^\d{6}$/;
      if (!pincodeRegex.test(value)) {
        return 'Pincode must be exactly 6 digits';
      }
    }
    if (name === 'latitude') {
      if (!value.trim()) return 'Latitude is required';
      if (isNaN(Number(value))) return 'Latitude must be a valid number';
    }
    if (name === 'longitude') {
      if (!value.trim()) return 'Longitude is required';
      if (isNaN(Number(value))) return 'Longitude must be a valid number';
    }
    if (name === 'maxDistance') {
      if (value === undefined || value === null || value === '') return 'Allowed distance is required';
      const num = Number(value);
      if (isNaN(num) || num <= 0) return 'Distance must be a positive number';
    }
    return '';
  };

  useEffect(() => {
    // Load from local storage first
    const saved = localStorage.getItem('adminCompanyDetailsDraft');
    if (saved) {
      try {
        setFormData(prev => ({ ...prev, ...JSON.parse(saved) }));
      } catch(e) {}
    }
    // Then fetch actual saved details
    fetchDetails();
  }, []);

  const fetchDetails = async () => {
    try {
      const res = await fetch(`${backendUrl}/api/settings/company-details`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success && data.data && Object.keys(data.data).length > 0) {
        const newData = {
          doorNumber: data.data.doorNumber || '',
          landmark: data.data.landmark || '',
          street: data.data.street || '',
          city: data.data.city || '',
          district: data.data.district || '',
          state: data.data.state || '',
          pincode: data.data.pincode || '',
          latitude: data.data.latitude || '',
          longitude: data.data.longitude || '',
          maxDistance: data.data.maxDistance || 200,
          companyPhone: data.data.companyPhone || '',
          companyEmail: data.data.companyEmail || '',
          companyLogo: data.data.companyLogo || '',
          companyStamp: data.data.companyStamp || '',
          salaryCycleStartDate: data.data.salaryCycleStartDate || '',
          salaryCycleEndDate: data.data.salaryCycleEndDate || '',
        };
        
        // Merge the local draft if it exists to preserve unsaved typed changes on refresh
        const saved = localStorage.getItem('adminCompanyDetailsDraft');
        if (saved) {
          try {
            const draft = JSON.parse(saved);
            const merged = { ...newData, ...draft };
            setFormData(merged);
            localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(merged));
            
            // Re-validate fields
            const newErrors: Record<string, string> = {};
            Object.keys(merged).forEach((key) => {
              const val = (merged as any)[key];
              const errorMsg = validateField(key, String(val || ''));
              if (errorMsg) {
                newErrors[key] = errorMsg;
              }
            });
            setErrors(newErrors);
          } catch (e) {
            setFormData(newData);
          }
        } else {
          setFormData(newData);
          localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(newData));
        }
      }
    } catch (err) {
      console.error('Failed to fetch company details', err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'companyLogo' | 'companyStamp') => {
    if (!e.target.files || e.target.files.length === 0) return;
    const file = e.target.files[0];
    
    if (field === 'companyLogo') setUploadingLogo(true);
    if (field === 'companyStamp') setUploadingStamp(true);
    
    try {
      const uploadData = new FormData();
      uploadData.append('image', file);
      
      const res = await fetch(`${backendUrl}/api/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: uploadData
      });
      const data = await res.json();
      if (data.success && data.data && data.data.url) {
        setFormData(prev => {
          const updated = { ...prev, [field]: data.data.url };
          localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(updated));
          return updated;
        });
        setMessage('File uploaded successfully');
        setIsError(false);
      } else {
        setMessage('Failed to upload file');
        setIsError(true);
      }
    } catch (err: any) {
      console.error(err);
      setMessage(err.message || 'File upload failed');
      setIsError(true);
    } finally {
      setUploadingLogo(false);
      setUploadingStamp(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    let cleanValue = value;
    if (name === 'pincode') {
      cleanValue = value.replace(/\D/g, '');
    } else if (name === 'companyPhone') {
      cleanValue = value.replace(/[^\d+]/g, '');
    }

    const limit = FIELD_LIMITS[name];
    if (limit !== undefined) {
      cleanValue = cleanValue.slice(0, limit);
    }

    const newData = { ...formData, [name]: cleanValue };
    setFormData(newData);
    localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(newData));

    const errorMsg = validateField(name, cleanValue);
    setErrors(prev => ({ ...prev, [name]: errorMsg }));
  };

  const handleGetCoordinates = async () => {
    const dataToGeocode = formData;
    const addressString = [dataToGeocode.doorNumber, dataToGeocode.street, dataToGeocode.city, dataToGeocode.state, dataToGeocode.pincode].filter(Boolean).join(', ');
    if (addressString.trim().length === 0) {
      setMessage('Please enter a valid address first.');
      setIsError(true);
      return;
    }

    try {
      const res = await fetch(`${backendUrl}/api/settings/geocode`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ address: addressString })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setFormData(prev => {
          const updated = { ...prev, latitude: data.data.lat, longitude: data.data.lng };
          localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(updated));
          return updated;
        });
      }
    } catch (err) {
      console.error('Geocoding error', err);
    }
  };

  const handleUseCurrentLocation = async () => {
    try {
      const position = await getHighAccuracyPosition();
      const lat = position.coords.latitude.toFixed(6);
      const lng = position.coords.longitude.toFixed(6);
      console.log(`[AdminCompany] GPS acquired: lat=${lat}, lon=${lng}, accuracy=${position.coords.accuracy}m`);
      setFormData(prev => {
        const updated = { ...prev, latitude: lat.toString(), longitude: lng.toString() };
        localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(updated));
        return updated;
      });
      setMessage('Successfully set coordinates to your current device location.');
      setIsError(false);
    } catch (error: any) {
      setMessage('Failed to get current location: ' + (error?.message || 'Unknown error'));
      setIsError(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate all fields
    const newErrors: Record<string, string> = {};
    Object.keys(formData).forEach((key) => {
      const val = (formData as any)[key];
      const errorMsg = validateField(key, String(val || ''));
      if (errorMsg) {
        newErrors[key] = errorMsg;
      }
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setMessage('Please resolve all validation errors in the form.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    try {
      const res = await fetch(`${backendUrl}/api/settings/company-details`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Company details updated successfully!');
        setIsError(false);
        if (data.data) {
          const updated = {
             ...formData, 
             latitude: data.data.latitude, 
             longitude: data.data.longitude 
          };
          setFormData(updated);
          localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(updated));
        }
      } else {
        setMessage(data.error || 'Failed to update');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage(err.message || 'An error occurred');
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
      <h2 className="text-xl font-bold text-yellow-500 mb-4">Company Details & Geofencing</h2>
      <p className="text-zinc-400 mb-6 text-sm">
        Configure the company address and maximum allowed distance for employee check-ins. 
        Latitude and longitude will auto-fill using MapQuest API automatically as you type. Your progress is saved.
      </p>

      <CustomToast 
        message={message} 
        type={isError ? 'error' : 'success'} 
        onClose={() => setMessage('')} 
      />

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Door Number</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.doorNumber || '').length} | Remaining: {100 - (formData.doorNumber || '').length}
              </span>
            </div>
            <input type="text" name="doorNumber" maxLength={100} value={formData.doorNumber || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.doorNumber ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.doorNumber && <span className="text-xs text-red-500 mt-1 block">{errors.doorNumber}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Street</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.street || '').length} | Remaining: {100 - (formData.street || '').length}
              </span>
            </div>
            <input type="text" name="street" maxLength={100} value={formData.street || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.street ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.street && <span className="text-xs text-red-500 mt-1 block">{errors.street}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Landmark</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.landmark || '').length} | Remaining: {100 - (formData.landmark || '').length}
              </span>
            </div>
            <input type="text" name="landmark" maxLength={100} value={formData.landmark || ''} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">City</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.city || '').length} | Remaining: {50 - (formData.city || '').length}
              </span>
            </div>
            <input type="text" name="city" maxLength={50} value={formData.city || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.city ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.city && <span className="text-xs text-red-500 mt-1 block">{errors.city}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">District</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.district || '').length} | Remaining: {50 - (formData.district || '').length}
              </span>
            </div>
            <input type="text" name="district" maxLength={50} value={formData.district || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.district ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.district && <span className="text-xs text-red-500 mt-1 block">{errors.district}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">State</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.state || '').length} | Remaining: {50 - (formData.state || '').length}
              </span>
            </div>
            <input type="text" name="state" maxLength={50} value={formData.state || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.state ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.state && <span className="text-xs text-red-500 mt-1 block">{errors.state}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Pincode</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.pincode || '').length} | Remaining: {6 - (formData.pincode || '').length}
              </span>
            </div>
            <input type="text" name="pincode" maxLength={6} value={formData.pincode || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.pincode ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.pincode && <span className="text-xs text-red-500 mt-1 block">{errors.pincode}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Company Phone</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.companyPhone || '').length} | Remaining: {12 - (formData.companyPhone || '').length}
              </span>
            </div>
            <input type="text" name="companyPhone" maxLength={12} value={formData.companyPhone || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.companyPhone ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.companyPhone && <span className="text-xs text-red-500 mt-1 block">{errors.companyPhone}</span>}
          </div>
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Company Email</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.companyEmail || '').length} | Remaining: {100 - (formData.companyEmail || '').length}
              </span>
            </div>
            <input type="email" name="companyEmail" maxLength={100} value={formData.companyEmail || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.companyEmail ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.companyEmail && <span className="text-xs text-red-500 mt-1 block">{errors.companyEmail}</span>}
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Company Logo</label>
            <div className="flex gap-2 items-center">
              <input type="file" ref={logoInputRef} onChange={(e) => handleFileUpload(e, 'companyLogo')} className="hidden" accept="image/*" />
              <button type="button" onClick={() => logoInputRef.current?.click()} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-white rounded-lg hover:bg-zinc-700 transition">
                {uploadingLogo ? 'Uploading...' : 'Choose Logo'}
              </button>
              {formData.companyLogo && <img src={formData.companyLogo} className="h-10 w-10 object-contain rounded border border-zinc-700" alt="Logo preview" />}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Company Stamp / Signature</label>
            <div className="flex gap-2 items-center">
              <input type="file" ref={stampInputRef} onChange={(e) => handleFileUpload(e, 'companyStamp')} className="hidden" accept="image/*" />
              <button type="button" onClick={() => stampInputRef.current?.click()} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-white rounded-lg hover:bg-zinc-700 transition">
                {uploadingStamp ? 'Uploading...' : 'Choose Stamp'}
              </button>
              {formData.companyStamp && <img src={formData.companyStamp} className="h-10 w-10 object-contain rounded border border-zinc-700" alt="Stamp preview" />}
            </div>
          </div>
        </div>

        <hr className="border-zinc-800 my-4" />
        
        <div className="flex flex-col md:flex-row items-start gap-4 mb-4 w-full">
          <div className="flex-1 w-full">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Latitude</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.latitude || '').length} | Remaining: {20 - (formData.latitude || '').length}
              </span>
            </div>
            <input type="text" name="latitude" maxLength={20} value={formData.latitude || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.latitude ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.latitude && <span className="text-xs text-red-500 mt-1 block">{errors.latitude}</span>}
          </div>
          <div className="flex-1 w-full">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Longitude</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {(formData.longitude || '').length} | Remaining: {20 - (formData.longitude || '').length}
              </span>
            </div>
            <input type="text" name="longitude" maxLength={20} value={formData.longitude || ''} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.longitude ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.longitude && <span className="text-xs text-red-500 mt-1 block">{errors.longitude}</span>}
          </div>
          <div className="flex-1 w-full">
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm font-medium text-zinc-400">Allowed Distance (meters)</label>
              <span className="text-[11px] text-zinc-400">
                Entered: {String(formData.maxDistance ?? 200).length} | Remaining: {6 - String(formData.maxDistance ?? 200).length}
              </span>
            </div>
            <input type="number" name="maxDistance" maxLength={6} value={formData.maxDistance ?? 200} onChange={handleChange} className={`w-full px-4 py-2 bg-zinc-800 border rounded-lg text-white ${errors.maxDistance ? 'border-red-500' : 'border-zinc-700'}`} />
            {errors.maxDistance && <span className="text-xs text-red-500 mt-1 block">{errors.maxDistance}</span>}
          </div>
          <div className="flex gap-2 self-end mt-4 md:mt-0">
            <button type="button" onClick={handleGetCoordinates} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-yellow-500 font-semibold rounded-lg hover:bg-zinc-700 transition-colors whitespace-nowrap">
              Show Coordinates
            </button>
            <button type="button" onClick={handleUseCurrentLocation} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-emerald-400 font-semibold rounded-lg hover:bg-zinc-700 transition-colors whitespace-nowrap">
              Use Current Location
            </button>
          </div>
        </div>

        <hr className="border-zinc-800 my-4" />
        
        <h3 className="text-lg font-semibold text-yellow-500 mb-2">Salary Cycle Settings</h3>
        <p className="text-zinc-400 mb-4 text-xs">
          Set the common salary cycle start and end dates. This cycle is used to calculate working days and employee attendance stats.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Salary Cycle Start Date</label>
            <input type="date" name="salaryCycleStartDate" value={formData.salaryCycleStartDate || ''} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Salary Cycle End Date</label>
            <input type="date" name="salaryCycleEndDate" value={formData.salaryCycleEndDate || ''} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button type="submit" disabled={loading} className="px-6 py-2 bg-yellow-500 text-black font-semibold rounded-lg hover:bg-yellow-400 transition-colors">
            {loading ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
