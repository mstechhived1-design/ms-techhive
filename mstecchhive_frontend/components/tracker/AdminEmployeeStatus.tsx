'use client';

import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

export default function AdminEmployeeStatus({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEmployees();
  }, [token]);

  const fetchEmployees = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/employees`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setEmployees(data.data);
    } catch (err) {
      console.error('Failed to fetch employees', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWFH = async (empId: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`${backendUrl}/api/employees/${empId}/wfh`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setEmployees(employees.map(e => e._id === empId ? { ...e, isWFH: data.data.isWFH } : e));
      }
    } catch (err) {
      console.error('Failed to toggle WFH', err);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>;
  }

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6">
      <h2 className="text-xl font-semibold text-yellow-500 mb-6">Employee Status & WFH</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-zinc-400">
          <thead className="text-xs uppercase bg-zinc-800 text-zinc-300 rounded-t-xl overflow-hidden">
            <tr>
              <th className="px-4 py-3 rounded-tl-xl">Employee</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Base Salary</th>
              <th className="px-4 py-3 text-right rounded-tr-xl">WFH Allow</th>
            </tr>
          </thead>
          <tbody>
            {employees.map(emp => (
              <tr key={emp._id} className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors">
                <td className="px-4 py-4 font-medium text-white flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-bold">
                    {emp.firstName?.[0]}
                  </div>
                  <div>
                    <div>{emp.firstName} {emp.lastName}</div>
                    <div className="text-xs text-zinc-500 font-normal">{emp.email}</div>
                  </div>
                </td>
                <td className="px-4 py-4 capitalize">{emp.role || 'employee'}</td>
                <td className="px-4 py-4">₹{emp.baseSalary?.toLocaleString() || 0}</td>
                <td className="px-4 py-4 text-right">
                  <button 
                    onClick={() => handleToggleWFH(emp._id, emp.isWFH)}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                      emp.isWFH 
                      ? 'bg-green-500/20 text-green-500 border border-green-500/50 hover:bg-green-500/30' 
                      : 'bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700'
                    }`}
                  >
                    {emp.isWFH ? 'WFH Active' : 'Enable WFH'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
