'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Clock, History } from 'lucide-react';

export default function OvertimeView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [overtimes, setOvertimes] = useState<any[]>([]);
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [hours, setHours] = useState('');
  const [description, setDescription] = useState('');
  
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchOvertimes();
  }, [token]);

  const fetchOvertimes = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/overtime/me`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        setOvertimes(data.overtimes || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogOvertime = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !hours || !description) {
      setMessage('All fields are required');
      return;
    }

    setRequesting(true);
    try {
      const res = await fetch(`${backendUrl}/api/overtime`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ date, hours: Number(hours), description })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Overtime logged successfully!');
        setHours('');
        setDescription('');
        fetchOvertimes();
      } else {
        setMessage(data.message || 'Failed to log overtime');
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Server error logging overtime');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8 bg-zinc-950 rounded-xl border border-zinc-800">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="bg-purple-500/20 border border-purple-500/50 text-purple-200 px-4 py-2 rounded-md">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Log Overtime */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5 text-purple-500" />
            <h3 className="font-bold text-white text-lg">Log Overtime</h3>
          </div>
          
          <form onSubmit={handleLogOvertime} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Date</label>
              <input
                type="date"
                max={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-purple-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Hours</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={hours}
                onChange={(e) => setHours(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-purple-500"
                placeholder="e.g. 2.5"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-purple-500"
                placeholder="What did you work on?"
                rows={3}
              />
            </div>
            <button
              type="submit"
              disabled={requesting}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded-lg flex justify-center items-center gap-2 transition-colors"
            >
              {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit Overtime'}
            </button>
          </form>
        </div>

        {/* Overtime History */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <History className="w-5 h-5 text-gray-400" />
            <h3 className="font-bold text-white text-lg">My Overtime History</h3>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[350px] pr-2 custom-scrollbar">
            {overtimes.length === 0 ? (
              <p className="text-gray-500 text-sm italic">No past overtime logs.</p>
            ) : (
              <div className="space-y-3">
                {overtimes.map((ot: any) => (
                  <div key={ot._id} className="bg-zinc-800 p-3 rounded-lg border border-zinc-700">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-white font-bold">{ot.hours} Hours</span>
                      <span className={`text-xs px-2 py-1 rounded font-semibold
                        ${ot.status === 'Approved' ? 'bg-green-500/20 text-green-500' : ''}
                        ${ot.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                        ${ot.status === 'Rejected' ? 'bg-red-500/20 text-red-500' : ''}
                        ${ot.status === 'Paid' ? 'bg-blue-500/20 text-blue-500' : ''}
                      `}>
                        {ot.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mb-2">{ot.description}</p>
                    <div className="flex justify-between items-end">
                      <span className="text-xs text-gray-500">{new Date(ot.date).toLocaleDateString()}</span>
                      {ot.adminRemarks && (
                        <span className="text-xs text-purple-400 italic">" {ot.adminRemarks} "</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
