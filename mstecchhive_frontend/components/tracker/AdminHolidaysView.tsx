'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Globe, Plus, Trash2 } from 'lucide-react';

export default function AdminHolidaysView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [publicHolidays, setPublicHolidays] = useState<any[]>([]);
  const [fetchingPublic, setFetchingPublic] = useState(false);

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

  const handleDeleteHoliday = async (id: string) => {
    if (!confirm('Are you sure you want to delete this holiday?')) return;
    try {
      const res = await fetch(`${backendUrl}/api/holidays/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setHolidays(prev => prev.filter(h => h._id !== id));
      }
    } catch (err) {
      console.error('Failed to delete holiday', err);
    }
  };

  const fetchPublicHolidays = async () => {
    setFetchingPublic(true);
    try {
      const year = new Date().getFullYear();
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/IN`);
      
      if (!res.ok || res.status === 204) {
        // Fallback to static common Indian holidays if API doesn't support IN/year
        console.warn('Nager API returned 204 or error, using fallback data.');
        const fallback = [
          { name: 'Republic Day', date: `${year}-01-26` },
          { name: 'Maha Shivaratri', date: `${year}-02-26` },
          { name: 'Holi', date: `${year}-03-03` },
          { name: 'Eid al-Fitr', date: `${year}-03-31` },
          { name: 'Ram Navami', date: `${year}-04-06` },
          { name: 'Ambedkar Jayanti', date: `${year}-04-14` },
          { name: 'Good Friday', date: `${year}-04-18` },
          { name: 'Eid al-Adha', date: `${year}-06-06` },
          { name: 'Muharram', date: `${year}-07-06` },
          { name: 'Independence Day', date: `${year}-08-15` },
          { name: 'Raksha Bandhan', date: `${year}-08-28` },
          { name: 'Janmashtami', date: `${year}-09-04` },
          { name: 'Gandhi Jayanti', date: `${year}-10-02` },
          { name: 'Dussehra', date: `${year}-10-21` },
          { name: 'Diwali', date: `${year}-11-09` },
          { name: 'Guru Nanak Jayanti', date: `${year}-11-24` },
          { name: 'Christmas Day', date: `${year}-12-25` }
        ];
        setPublicHolidays(fallback);
        return;
      }

      const data = await res.json();
      if (Array.isArray(data)) {
        setPublicHolidays(data);
      }
    } catch (err) {
      console.error('Failed to fetch public holidays', err);
      // Fallback on catch as well
      const year = new Date().getFullYear();
      setPublicHolidays([
          { name: 'Republic Day', date: `${year}-01-26` },
          { name: 'Maha Shivaratri', date: `${year}-02-26` },
          { name: 'Holi', date: `${year}-03-03` },
          { name: 'Eid al-Fitr', date: `${year}-03-31` },
          { name: 'Ram Navami', date: `${year}-04-06` },
          { name: 'Ambedkar Jayanti', date: `${year}-04-14` },
          { name: 'Good Friday', date: `${year}-04-18` },
          { name: 'Eid al-Adha', date: `${year}-06-06` },
          { name: 'Muharram', date: `${year}-07-06` },
          { name: 'Independence Day', date: `${year}-08-15` },
          { name: 'Raksha Bandhan', date: `${year}-08-28` },
          { name: 'Janmashtami', date: `${year}-09-04` },
          { name: 'Gandhi Jayanti', date: `${year}-10-02` },
          { name: 'Dussehra', date: `${year}-10-21` },
          { name: 'Diwali', date: `${year}-11-09` },
          { name: 'Guru Nanak Jayanti', date: `${year}-11-24` },
          { name: 'Christmas Day', date: `${year}-12-25` }
      ]);
    } finally {
      setFetchingPublic(false);
    }
  };

  const handleAddPublicHoliday = async (name: string, date: string) => {
    try {
      const res = await fetch(`${backendUrl}/api/holidays`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name, date })
      });
      const data = await res.json();
      if (data.success) {
        setHolidays([...holidays, data.data]);
      }
    } catch (err) {
      console.error('Failed to add public holiday', err);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>;
  }

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6 max-w-4xl">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-yellow-500">Festival Holidays</h2>
        <button 
          onClick={fetchPublicHolidays} 
          disabled={fetchingPublic}
          className="bg-zinc-800 border border-zinc-700 text-zinc-300 px-4 py-2 rounded-lg text-sm hover:bg-zinc-700 transition flex items-center gap-2"
        >
          {fetchingPublic ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
          Fetch India Holidays ({new Date().getFullYear()})
        </button>
      </div>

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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {holidays.map(hol => (
          <div key={hol._id} className="flex justify-between items-center bg-zinc-800 p-4 rounded-xl border border-zinc-700 shadow-sm">
            <div>
              <div className="font-semibold text-white">{hol.name}</div>
              <div className="text-xs font-medium text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded-full inline-block mt-1">{new Date(hol.date).toLocaleDateString()}</div>
            </div>
            <button 
              onClick={() => handleDeleteHoliday(hol._id)}
              className="p-2 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors"
              title="Delete Holiday"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        {holidays.length === 0 && <p className="text-zinc-500 italic col-span-full">No holidays configured.</p>}
      </div>

      {publicHolidays.length > 0 && (
        <div className="mt-8 border-t border-zinc-800 pt-8">
          <h3 className="text-lg font-semibold text-zinc-300 mb-4 flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-400" /> Real Public Holidays
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-700">
            {publicHolidays.map((hol, idx) => {
              const exists = holidays.some(h => new Date(h.date).toISOString().slice(0,10) === hol.date);
              return (
                <div key={idx} className="flex justify-between items-center bg-zinc-900/50 p-4 rounded-xl border border-zinc-800">
                  <div>
                    <div className="font-medium text-zinc-300 text-sm">{hol.name}</div>
                    <div className="text-xs text-zinc-500">{new Date(hol.date).toLocaleDateString()}</div>
                  </div>
                  {!exists ? (
                    <button 
                      onClick={() => handleAddPublicHoliday(hol.name, hol.date)}
                      className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg hover:bg-indigo-500/20 transition-colors"
                      title="Add to system"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  ) : (
                    <span className="text-xs text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded">Added</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
