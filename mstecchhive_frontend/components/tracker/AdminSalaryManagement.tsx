'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, DollarSign, HandCoins, UserCircle, FileText } from 'lucide-react';
import PayslipView from './PayslipView';

export default function AdminSalaryManagement({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  const [employees, setEmployees] = useState<any[]>([]);
  const [advances, setAdvances] = useState<any[]>([]);
  const [message, setMessage] = useState('');

  // Editing state for Salary
  const [editingEmployeeId, setEditingEmployeeId] = useState<string | null>(null);
  const [baseSalary, setBaseSalary] = useState<number>(0);
  const [allowances, setAllowances] = useState<number>(0);
  const [deductions, setDeductions] = useState<number>(0);
  const [salaryPerAnnum, setSalaryPerAnnum] = useState<string>('');
  const [deductPF, setDeductPF] = useState<boolean>(false);
  const [deductESI, setDeductESI] = useState<boolean>(false);
  const [reason, setReason] = useState<string>('');
  const [monthlyBonus, setMonthlyBonus] = useState<number>(0);
  const [updatingSalary, setUpdatingSalary] = useState(false);

  // Status updating state for Advances
  const [adminRemarks, setAdminRemarks] = useState('');
  const [updatingAdvanceId, setUpdatingAdvanceId] = useState<string | null>(null);

  const getLpaPreview = (lpaVal: string) => {
    if (!lpaVal) return { monthly: 0, basic: 0, allowances: 0 };
    const clean = lpaVal.toLowerCase().replace(/[^0-9.]/g, '');
    const num = parseFloat(clean);
    if (isNaN(num) || num <= 0) return { monthly: 0, basic: 0, allowances: 0 };
    const annual = num < 100 ? num * 100000 : num;
    const monthly = annual / 12;
    const basic = monthly * 0.50;
    const allowances = monthly * 0.50;
    return {
      monthly: Math.round(monthly),
      basic: Math.round(basic),
      allowances: Math.round(allowances)
    };
  };

  // Payslip state
  const [showPayslip, setShowPayslip] = useState(false);
  const [payslipEmployee, setPayslipEmployee] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, [token]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, advRes] = await Promise.all([
        fetch(`${backendUrl}/api/salary/all`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/advance/all`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      const empData = await empRes.json();
      const advData = await advRes.json();
      if (empData.success) setEmployees(empData.employees || []);
      if (advData.success) setAdvances(advData.advances || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleEditSalaryClick = (emp: any) => {
    setEditingEmployeeId(emp._id);
    setBaseSalary(emp.salaryStructure?.baseSalary || 0);
    setAllowances(emp.salaryStructure?.allowances || 0);
    setDeductions(emp.salaryStructure?.deductions || 0);
    setSalaryPerAnnum(emp.salaryStructure?.salaryPerAnnum || '');
    setDeductPF(emp.salaryStructure?.deductPF || false);
    setDeductESI(emp.salaryStructure?.deductESI || false);
    setMonthlyBonus(emp.salaryStructure?.monthlyBonus || 0);
    setReason('');
  };

  const handleSaveSalary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployeeId) return;

    setUpdatingSalary(true);
    try {
      const res = await fetch(`${backendUrl}/api/salary/${editingEmployeeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ salaryPerAnnum, deductPF, deductESI, reason, monthlyBonus })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Salary updated successfully');
        setEditingEmployeeId(null);
        fetchData();
      } else {
        setMessage(data.message || 'Failed to update salary');
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Error updating salary');
    } finally {
      setUpdatingSalary(false);
    }
  };

  const handleUpdateAdvanceStatus = async (advanceId: string, status: string) => {
    setUpdatingAdvanceId(advanceId);
    try {
      const res = await fetch(`${backendUrl}/api/advance/${advanceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status, adminRemarks })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Advance payment ${status}`);
        setAdminRemarks('');
        fetchData();
      } else {
        setMessage(data.message || 'Failed to update advance status');
      }
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error(error);
      setMessage('Error updating advance status');
    } finally {
      setUpdatingAdvanceId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-12 bg-zinc-950 rounded-xl border border-zinc-800">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 bg-zinc-950 p-4 sm:p-6 rounded-xl border border-zinc-800 shadow-xl mt-8">
      <div>
        <h2 className="text-2xl font-bold text-white mb-2">Salary & Advance Management</h2>
        <p className="text-zinc-400">Manage employee salary structures and approve advance payments.</p>
      </div>

      {message && (
        <div className="bg-green-500/20 text-green-400 border border-green-500/50 p-3 rounded-lg font-semibold">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Salary Management Column */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <DollarSign className="w-5 h-5 text-green-500" />
            <h3 className="font-bold text-white text-lg">Employee Salaries</h3>
          </div>
          
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {employees.map(emp => (
              <div key={emp._id} className="bg-zinc-900 border border-zinc-800 p-3 sm:p-4 rounded-xl">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <UserCircle className="w-8 h-8 text-gray-500" />
                    <div>
                      <h4 className="font-bold text-white">{emp.firstName} {emp.lastName}</h4>
                      <p className="text-xs text-gray-400">{emp.email}</p>
                    </div>
                  </div>
                  {editingEmployeeId !== emp._id && (
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setPayslipEmployee(emp);
                          setShowPayslip(true);
                        }}
                        className="text-xs bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-500 px-3 py-1 rounded-md transition-colors flex items-center gap-1"
                      >
                        <FileText className="w-3 h-3" /> Payslip
                      </button>
                      <button 
                        onClick={() => handleEditSalaryClick(emp)}
                        className="text-xs bg-zinc-800 hover:bg-zinc-700 text-gray-300 px-3 py-1 rounded-md transition-colors"
                      >
                        Edit Salary
                      </button>
                    </div>
                  )}
                </div>

                 {editingEmployeeId === emp._id ? (
                  <form onSubmit={handleSaveSalary} className="bg-zinc-800 p-4 rounded-lg space-y-3 border border-zinc-700">
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Salary Per Annum (LPA)</label>
                      <input 
                        type="text" 
                        value={salaryPerAnnum} 
                        onChange={e => setSalaryPerAnnum(e.target.value)} 
                        placeholder="e.g. 3LPA or 300000"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded p-2 text-sm text-white" 
                      />
                    </div>
                    {salaryPerAnnum && (
                      <div className="bg-zinc-900/50 p-2.5 rounded border border-zinc-700/50 grid grid-cols-3 gap-2 text-[10px]">
                        <div>
                          <span className="text-zinc-500 block text-[9px] uppercase">Monthly Gross</span>
                          <span className="text-white font-semibold">₹{getLpaPreview(salaryPerAnnum).monthly.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[9px] uppercase">Basic (50%)</span>
                          <span className="text-white font-semibold">₹{getLpaPreview(salaryPerAnnum).basic.toLocaleString()}</span>
                        </div>
                        <div>
                          <span className="text-zinc-500 block text-[9px] uppercase">Allowances (50%)</span>
                          <span className="text-white font-semibold">₹{getLpaPreview(salaryPerAnnum).allowances.toLocaleString()}</span>
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="text-xs text-gray-400 block mb-1">Monthly Bonus (₹)</label>
                      <input 
                        type="number" 
                        value={monthlyBonus} 
                        onChange={e => setMonthlyBonus(Number(e.target.value))} 
                        placeholder="e.g. 5000"
                        className="w-full bg-zinc-900 border border-zinc-700 rounded p-2 text-sm text-white" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-400">Reason for change (optional)</label>
                      <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Annual Increment" className="w-full bg-zinc-900 border border-zinc-700 rounded p-1.5 text-sm text-white" />
                    </div>
                    <div className="flex gap-4 items-center py-1">
                      <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer select-none">
                        <input type="checkbox" checked={deductPF} onChange={e => setDeductPF(e.target.checked)} className="rounded border-zinc-700 bg-zinc-900 text-yellow-500 focus:ring-yellow-500" />
                        Deduct PF (Standard 12%)
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-gray-300 cursor-pointer select-none">
                        <input type="checkbox" checked={deductESI} onChange={e => setDeductESI(e.target.checked)} className="rounded border-zinc-700 bg-zinc-900 text-yellow-500 focus:ring-yellow-500" />
                        Deduct ESI (Standard 0.75%)
                      </label>
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button type="button" onClick={() => setEditingEmployeeId(null)} className="flex-1 bg-zinc-700 hover:bg-zinc-600 text-white text-xs py-2 rounded">Cancel</button>
                      <button type="submit" disabled={updatingSalary} className="flex-1 bg-yellow-500 hover:bg-yellow-600 text-black font-bold text-xs py-2 rounded flex justify-center items-center">
                        {updatingSalary ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Save'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="bg-zinc-800 p-3 rounded-lg flex justify-between text-sm gap-2 overflow-x-auto">
                    {emp.salaryStructure?.salaryPerAnnum && (
                      <div className="min-w-fit">
                        <span className="text-gray-400 block text-xs">Annual (LPA)</span>
                        <span className="text-yellow-500 font-bold">{emp.salaryStructure.salaryPerAnnum}</span>
                      </div>
                    )}
                    <div className="min-w-fit">
                      <span className="text-gray-400 block text-xs">Base</span>
                      <span className="text-white">₹{(emp.salaryStructure?.baseSalary || 0).toLocaleString()}</span>
                    </div>
                    <div className="min-w-fit">
                      <span className="text-gray-400 block text-xs">Allowances</span>
                      <span className="text-green-400">+₹{(emp.salaryStructure?.allowances || 0).toLocaleString()}</span>
                    </div>
                    <div className="min-w-fit">
                      <span className="text-gray-400 block text-xs">Bonus</span>
                      <span className="text-green-400">+₹{(emp.salaryStructure?.monthlyBonus || 0).toLocaleString()}</span>
                    </div>
                    <div className="text-right min-w-fit ml-auto">
                      <span className="text-gray-400 block text-xs">Net</span>
                      <span className="text-yellow-500 font-bold">₹{((emp.salaryStructure?.baseSalary || 0) + (emp.salaryStructure?.allowances || 0) + (emp.salaryStructure?.monthlyBonus || 0) - (emp.salaryStructure?.deductions || 0)).toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Advances Management Column */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <HandCoins className="w-5 h-5 text-yellow-500" />
            <h3 className="font-bold text-white text-lg">Advance Requests</h3>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {advances.length === 0 ? (
              <div className="text-gray-500 italic p-4 text-center border border-dashed border-zinc-800 rounded-xl">No advance requests found.</div>
            ) : (
              advances.map(adv => (
                <div key={adv._id} className="bg-zinc-900 border border-zinc-800 p-3 sm:p-4 rounded-xl">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-white">{adv.employeeId?.firstName} {adv.employeeId?.lastName}</h4>
                      <span className="text-xs text-gray-500">{new Date(adv.requestDate).toLocaleDateString()}</span>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded font-semibold
                      ${adv.status === 'Approved' ? 'bg-green-500/20 text-green-500' : ''}
                      ${adv.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-500' : ''}
                      ${adv.status === 'Rejected' ? 'bg-red-500/20 text-red-500' : ''}
                      ${adv.status === 'Deducted' ? 'bg-blue-500/20 text-blue-500' : ''}
                    `}>
                      {adv.status}
                    </span>
                  </div>

                  <div className="bg-zinc-800 p-3 rounded-lg mb-3">
                    <div className="flex justify-between items-center border-b border-zinc-700 pb-2 mb-2">
                      <span className="text-gray-400 text-sm">Requested Amount</span>
                      <span className="text-white font-bold text-lg">₹{adv.amount.toLocaleString()}</span>
                    </div>
                    <p className="text-sm text-gray-300">Reason: <span className="text-gray-400">{adv.reason}</span></p>
                  </div>

                  {adv.status === 'Pending' && (
                    <div className="space-y-2">
                      <input 
                        type="text" 
                        value={updatingAdvanceId === adv._id ? adminRemarks : ''}
                        onChange={e => {
                          if (updatingAdvanceId !== adv._id) setUpdatingAdvanceId(adv._id);
                          setAdminRemarks(e.target.value);
                        }}
                        placeholder="Admin remarks (optional)" 
                        className="w-full bg-zinc-800 border border-zinc-700 rounded p-2 text-sm text-white outline-none"
                      />
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleUpdateAdvanceStatus(adv._id, 'Approved')}
                          disabled={updatingAdvanceId === adv._id && adminRemarks.length === 0 ? false : updatingAdvanceId !== null && updatingAdvanceId !== adv._id}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 rounded transition-colors"
                        >
                          Approve
                        </button>
                        <button 
                          onClick={() => handleUpdateAdvanceStatus(adv._id, 'Rejected')}
                          disabled={updatingAdvanceId === adv._id && adminRemarks.length === 0 ? false : updatingAdvanceId !== null && updatingAdvanceId !== adv._id}
                          className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 rounded transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {adv.status !== 'Pending' && adv.adminRemarks && (
                    <div className="mt-2 text-sm">
                      <span className="text-gray-500 text-xs block">Admin Remarks</span>
                      <span className="text-yellow-400 italic">{adv.adminRemarks}</span>
                    </div>
                  )}
                  
                  {adv.status === 'Approved' && (
                    <div className="mt-3 text-right">
                       <button 
                          onClick={() => {
                            setUpdatingAdvanceId(adv._id);
                            setAdminRemarks(''); // Or keep it
                            handleUpdateAdvanceStatus(adv._id, 'Deducted')
                          }}
                          className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded transition-colors"
                        >
                          Mark as Deducted
                        </button>
                    </div>
                  )}

                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {showPayslip && (
        <PayslipView
          employee={payslipEmployee}
          employees={employees}
          onClose={() => setShowPayslip(false)}
          token={token}
          backendUrl={backendUrl}
        />
      )}
    </div>
  );
}
