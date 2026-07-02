'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, DollarSign, TrendingUp, HandCoins, History, FileText } from 'lucide-react';
import PayslipView from './PayslipView';

export default function SalaryView({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [salaryInfo, setSalaryInfo] = useState<any>(null);
  const [advances, setAdvances] = useState<any[]>([]);
  
  const [advanceAmount, setAdvanceAmount] = useState('');
  const [advanceReason, setAdvanceReason] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState('');

  // Payslip state
  const [showPayslip, setShowPayslip] = useState(false);
  const [employeeDetails, setEmployeeDetails] = useState<any>(null);
  const generatorRef = React.useRef<HTMLDivElement>(null);
  const handleOpenGenerator = () => {
    setShowPayslip(true);
    setTimeout(() => {
      generatorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [salaryRes, advanceRes, profileRes] = await Promise.all([
        fetch(`${backendUrl}/api/salary/me`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/advance/me`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/employee-auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      const salaryData = await salaryRes.json();
      const advanceData = await advanceRes.json();
      const profileData = await profileRes.json();
      
      if (salaryData.success) setSalaryInfo(salaryData);
      if (advanceData.success) setAdvances(advanceData.advances || []);
      if (profileData.success) setEmployeeDetails(profileData.employee || profileData.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAdvance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!advanceAmount || !advanceReason) {
      setMessage('Please enter amount and reason');
      return;
    }

    setRequesting(true);
    try {
      const res = await fetch(`${backendUrl}/api/advance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: Number(advanceAmount), reason: advanceReason })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Advance requested successfully!');
        setAdvanceAmount('');
        setAdvanceReason('');
        fetchData();
      } else {
        setMessage(data.message || 'Failed to request advance');
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setMessage('Server error requesting advance');
    } finally {
      setRequesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8 bg-zinc-950 rounded-xl border border-zinc-800">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  const { salaryStructure, incrementHistory } = salaryInfo || {};
  const baseSalary = salaryStructure?.baseSalary || 0;
  const allowances = salaryStructure?.allowances || 0;
  const deductions = salaryStructure?.deductions || 0;
  const monthlyBonus = salaryStructure?.monthlyBonus || 0;
  const netSalary = baseSalary + allowances + monthlyBonus - deductions;

  return (
    <div className="space-y-6">
      {message && (
        <div className="bg-yellow-500/20 border border-yellow-500/50 text-yellow-200 px-4 py-2 rounded-md">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Salary Information */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 sm:p-6 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-500" />
              <h3 className="font-bold text-white text-lg">My Salary Structure</h3>
            </div>
            <button
              onClick={handleOpenGenerator}
              className="bg-yellow-500 hover:bg-yellow-600 text-black px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors"
            >
              <FileText className="w-4 h-4" /> Download Payslip
            </button>
          </div>
          
          <div className="bg-zinc-800 p-4 rounded-xl space-y-3">
            <div className="flex justify-between items-center pb-2 border-b border-zinc-700">
              <span className="text-gray-400">Base Salary</span>
              <span className="text-white font-semibold">₹{baseSalary.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-700">
              <span className="text-gray-400">Allowances</span>
              <span className="text-green-400 font-semibold">+₹{allowances.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-700">
              <span className="text-gray-400">Monthly Bonus</span>
              <span className="text-green-400 font-semibold">+₹{monthlyBonus.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pb-2 border-b border-zinc-700">
              <span className="text-gray-400">Deductions</span>
              <span className="text-red-400 font-semibold">-₹{deductions.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-white font-bold">Net Monthly Salary</span>
              <span className="text-yellow-500 font-bold text-xl">₹{netSalary.toLocaleString()}</span>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-blue-500" />
            <h3 className="font-bold text-white text-md">Increment History</h3>
          </div>
          <div className="flex-1 overflow-y-auto max-h-40 pr-2">
            {!incrementHistory || incrementHistory.length === 0 ? (
              <p className="text-gray-500 text-sm italic">No increment history available.</p>
            ) : (
              <div className="space-y-3">
                {incrementHistory.map((inc: any, i: number) => (
                  <div key={i} className="bg-zinc-800 p-3 rounded-lg flex justify-between items-center border border-zinc-700">
                    <div>
                      <span className="text-xs text-gray-400 block">{new Date(inc.date).toLocaleDateString()}</span>
                      <span className="text-sm text-gray-300 block">{inc.reason}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-500 line-through block">₹{inc.previousSalary}</span>
                      <span className="text-sm text-green-400 font-bold block">₹{inc.newSalary}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Advance Payments */}
        <div className="bg-zinc-900 rounded-2xl border border-zinc-800 p-4 sm:p-6 flex flex-col">
          <div className="flex items-center gap-2 mb-6">
            <HandCoins className="w-5 h-5 text-yellow-500" />
            <h3 className="font-bold text-white text-lg">Advance Payments</h3>
          </div>

          <form onSubmit={handleRequestAdvance} className="bg-zinc-800 p-4 rounded-xl border border-zinc-700 mb-6 space-y-4">
            <h4 className="text-sm font-semibold text-white mb-2">Request New Advance</h4>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Amount (₹)</label>
              <input
                type="number"
                min="1"
                value={advanceAmount}
                onChange={(e) => setAdvanceAmount(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-yellow-500"
                placeholder="e.g. 5000"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Reason</label>
              <textarea
                value={advanceReason}
                onChange={(e) => setAdvanceReason(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 rounded-lg p-2 text-white outline-none focus:border-yellow-500"
                placeholder="Reason for advance payment"
                rows={2}
              />
            </div>
            <button
              type="submit"
              disabled={requesting}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-bold py-2 rounded-lg flex justify-center items-center gap-2"
            >
              {requesting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Request Advance'}
            </button>
          </form>

          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-gray-400" />
            <h3 className="font-bold text-white text-md">Advance History</h3>
          </div>
          <div className="flex-1 overflow-y-auto max-h-40 pr-2">
            {advances.length === 0 ? (
              <p className="text-gray-500 text-sm italic">No past advance requests.</p>
            ) : (
              <div className="space-y-3">
                {advances.map((adv: any) => (
                  <div key={adv._id} className="bg-zinc-800 p-3 rounded-lg border border-zinc-700">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-white font-bold">₹{adv.amount.toLocaleString()}</span>
                      <span className={`text-xs px-2 py-1 rounded font-semibold
                        ${adv.status === 'Approved' ? 'bg-green-500/20 text-green-500' : ''}
                        ${adv.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                        ${adv.status === 'Rejected' ? 'bg-red-500/20 text-red-500' : ''}
                        ${adv.status === 'Deducted' ? 'bg-blue-500/20 text-blue-500' : ''}
                      `}>
                        {adv.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mb-2">{adv.reason}</p>
                    <div className="flex justify-between items-end">
                      <span className="text-xs text-gray-500">{new Date(adv.requestDate).toLocaleDateString()}</span>
                      {adv.adminRemarks && (
                        <span className="text-xs text-yellow-500 italic">" {adv.adminRemarks} "</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showPayslip && (
        <div ref={generatorRef} className="bg-zinc-950 rounded-2xl border border-zinc-800 p-2 sm:p-4 md:p-6 shadow-2xl relative mt-6">
          <div className="flex justify-between items-center mb-4 border-b border-zinc-800 pb-4">
            <h3 className="text-lg font-bold text-yellow-500">Payslip Preview & Generator</h3>
            <button 
              onClick={() => setShowPayslip(false)} 
              className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-yellow-500 rounded-lg text-xs font-bold border border-zinc-700 transition-colors"
            >
              Close Generator
            </button>
          </div>
          <PayslipView
            employee={employeeDetails}
            token={token}
            backendUrl={backendUrl}
            isEmployee={true}
          />
        </div>
      )}
    </div>
  );
}
