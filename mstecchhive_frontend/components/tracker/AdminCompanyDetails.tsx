import React, { useState, useEffect, useRef } from 'react';
import CustomToast from '../ui/CustomToast';

interface AdminCompanyDetailsProps {
  token: string;
  backendUrl: string;
}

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
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Load from local storage first
    const saved = localStorage.getItem('adminCompanyDetailsDraft');
    if (saved) {
      try {
        setFormData(JSON.parse(saved));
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
        };
        setFormData(newData);
        localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(newData));
      }
    } catch (err) {
      console.error('Failed to fetch company details', err);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const newData = { ...formData, [name]: value };
    setFormData(newData);
    localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(newData));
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

  const handleUseCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude.toFixed(6);
          const lng = position.coords.longitude.toFixed(6);
          setFormData(prev => {
            const updated = { ...prev, latitude: lat.toString(), longitude: lng.toString() };
            localStorage.setItem('adminCompanyDetailsDraft', JSON.stringify(updated));
            return updated;
          });
          setMessage('Successfully set coordinates to your current device location.');
          setIsError(false);
        },
        (error) => {
          setMessage('Failed to get current location: ' + error.message);
          setIsError(true);
        },
        { enableHighAccuracy: true }
      );
    } else {
      setMessage('Geolocation is not supported by your browser.');
      setIsError(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
            <label className="block text-sm font-medium text-zinc-400 mb-1">Door Number</label>
            <input type="text" name="doorNumber" value={formData.doorNumber} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Street</label>
            <input type="text" name="street" value={formData.street} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Landmark</label>
            <input type="text" name="landmark" value={formData.landmark} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">City</label>
            <input type="text" name="city" value={formData.city} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">District</label>
            <input type="text" name="district" value={formData.district} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">State</label>
            <input type="text" name="state" value={formData.state} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Pincode</label>
            <input type="text" name="pincode" value={formData.pincode} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
        </div>

        <hr className="border-zinc-800 my-4" />
        
        <div className="flex flex-col md:flex-row items-end gap-4 mb-4">
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-400 mb-1">Latitude</label>
            <input type="text" name="latitude" value={formData.latitude} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-400 mb-1">Longitude</label>
            <input type="text" name="longitude" value={formData.longitude} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-zinc-400 mb-1">Allowed Distance (meters)</label>
            <input type="number" name="maxDistance" value={formData.maxDistance} onChange={handleChange} className="w-full px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleGetCoordinates} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-yellow-500 font-semibold rounded-lg hover:bg-zinc-700 transition-colors whitespace-nowrap">
              Show Coordinates
            </button>
            <button type="button" onClick={handleUseCurrentLocation} className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-emerald-400 font-semibold rounded-lg hover:bg-zinc-700 transition-colors whitespace-nowrap">
              Use Current Location
            </button>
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
