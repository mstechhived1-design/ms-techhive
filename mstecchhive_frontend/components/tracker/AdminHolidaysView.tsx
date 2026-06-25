'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function AdminHolidaysView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchHolidays();
  }, [token]);

  const fetchHolidays = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/holidays`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setHolidays(data.data);
    } catch (err) {
      console.error('Failed to fetch holidays', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setAdding(true);
      const res = await fetch(`${backendUrl}/api/holidays`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newHolidayName, date: newHolidayDate })
      });
      const data = await res.json();
      if (data.success) {
        setHolidays([...holidays, data.data]);
        setNewHolidayName('');
        setNewHolidayDate('');
      }
    } catch (err) {
      console.error('Failed to add holiday', err);
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>;
  }

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6 max-w-4xl">
      <h2 className="text-xl font-semibold text-yellow-500 mb-6">Festival Holidays</h2>
      <form onSubmit={handleAddHoliday} className="flex flex-col sm:flex-row gap-4 mb-8 bg-zinc-800 p-4 rounded-xl border border-zinc-700">
        <input 
          type="text" 
          required 
          value={newHolidayName} 
          onChange={e => setNewHolidayName(e.target.value)} 
          placeholder="Holiday Name (e.g., Diwali)" 
          className="flex-1 bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-yellow-500" 
        />
        <input 
          type="date" 
          required 
          value={newHolidayDate} 
          onChange={e => setNewHolidayDate(e.target.value)} 
          className="w-full sm:w-48 bg-zinc-900 border border-zinc-700 rounded-lg p-3 text-sm text-white focus:outline-none focus:border-yellow-500" 
        />
        <button 
          type="submit" 
          disabled={adding} 
          className="bg-yellow-500 text-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 transition-colors flex justify-center items-center"
        >
          {adding ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Add Holiday'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {holidays.map(hol => (
          <div key={hol._id} className="flex justify-between items-center bg-zinc-800 p-4 rounded-xl border border-zinc-700 shadow-sm">
            <span className="font-semibold text-white">{hol.name}</span>
            <span className="text-sm font-medium text-yellow-500 bg-yellow-500/10 px-3 py-1 rounded-full">{new Date(hol.date).toLocaleDateString()}</span>
          </div>
        ))}
        {holidays.length === 0 && <p className="text-zinc-500 italic col-span-full">No holidays configured.</p>}
      </div>
    </div>
  );
}
