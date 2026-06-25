'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Clock, UserCircle } from 'lucide-react';

export default function AdminOvertimeManagement({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [overtimes, setOvertimes] = useState<any[]>([]);
  const [message, setMessage] = useState('');

  const [adminRemarks, setAdminRemarks] = useState('');
  const [updatingOtId, setUpdatingOtId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/overtime/all`, { headers: { Authorization: `Bearer ${token}` } });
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

  const handleUpdateStatus = async (otId: string, status: string) => {
    setUpdatingOtId(otId);
    try {
      const res = await fetch(`${backendUrl}/api/overtime/${otId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, adminRemarks })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Overtime marked as ${status}`);
        setAdminRemarks('');
        fetchData();
      } else {
        setMessage(data.message || 'Failed to update status');
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Error updating overtime status');
    } finally {
      setUpdatingOtId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12 bg-zinc-950 rounded-xl border border-zinc-800">
        <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 bg-zinc-950 p-4 sm:p-6 rounded-xl border border-zinc-800 shadow-xl mt-8">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Overtime Management</h2>
        <p className="text-zinc-400">Review and approve employee overtime requests.</p>
      </div>

      {message && (
        <div className="bg-purple-500/20 text-purple-400 border border-purple-500/50 p-3 rounded-lg font-semibold">
          {message}
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-purple-500" />
        <h3 className="font-bold text-white text-lg">All Overtime Logs</h3>
      </div>

      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
        {overtimes.length === 0 ? (
          <div className="text-gray-500 italic p-4 text-center border border-dashed border-zinc-800 rounded-xl">No overtime logs found.</div>
        ) : (
          overtimes.map(ot => (
            <div key={ot._id} className="bg-zinc-900 border border-zinc-800 p-3 sm:p-4 rounded-xl">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <UserCircle className="w-8 h-8 text-gray-500" />
                  <div>
                    <h4 className="font-bold text-white">{ot.employeeId?.firstName} {ot.employeeId?.lastName}</h4>
                    <span className="text-xs text-gray-500">{new Date(ot.date).toLocaleDateString()}</span>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded font-semibold
                  ${ot.status === 'Approved' ? 'bg-green-500/20 text-green-500' : ''}
                  ${ot.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                  ${ot.status === 'Rejected' ? 'bg-red-500/20 text-red-500' : ''}
                  ${ot.status === 'Paid' ? 'bg-blue-500/20 text-blue-500' : ''}
                `}>
                  {ot.status}
                </span>
              </div>

              <div className="bg-zinc-800 p-3 rounded-lg mb-3">
                <div className="flex justify-between items-center border-b border-zinc-700 pb-2 mb-2">
                  <span className="text-gray-400 text-sm">Logged Hours</span>
                  <span className="text-white font-bold text-lg">{ot.hours} Hours</span>
                </div>
                <p className="text-sm text-gray-300">Description: <span className="text-gray-400">{ot.description}</span></p>
              </div>

              {ot.status === 'Pending' && (
                <div className="space-y-2">
                  <input 
                    type="text" 
                    value={updatingOtId === ot._id ? adminRemarks : ''}
                    onChange={e => {
                      if (updatingOtId !== ot._id) setUpdatingOtId(ot._id);
                      setAdminRemarks(e.target.value);
                    }}
                    placeholder="Admin remarks (optional)" 
                    className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-sm text-white outline-none"
                  />
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleUpdateStatus(ot._id, 'Approved')}
                      disabled={updatingOtId === ot._id && adminRemarks.length === 0 ? false : updatingOtId !== null && updatingOtId !== ot._id}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded transition-colors"
                    >
                      Approve
                    </button>
                    <button 
                      onClick={() => handleUpdateStatus(ot._id, 'Rejected')}
                      disabled={updatingOtId === ot._id && adminRemarks.length === 0 ? false : updatingOtId !== null && updatingOtId !== ot._id}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 rounded transition-colors"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}

              {ot.status !== 'Pending' && ot.adminRemarks && (
                <div className="mt-2 text-sm">
                  <span className="text-gray-500 text-xs block">Admin Remarks</span>
                  <span className="text-purple-400 italic">{ot.adminRemarks}</span>
                </div>
              )}
              
              {ot.status === 'Approved' && (
                <div className="mt-3 text-right">
                   <button 
                      onClick={() => {
                        setUpdatingOtId(ot._id);
                        setAdminRemarks('');
                        handleUpdateStatus(ot._id, 'Paid')
                      }}
                      className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded transition-colors"
                    >
                      Mark as Paid
                    </button>
                </div>
              )}

            </div>
          ))
        )}
      </div>
    </div>
  );
}
