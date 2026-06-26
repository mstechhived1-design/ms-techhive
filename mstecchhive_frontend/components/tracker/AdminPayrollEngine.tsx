'use client';

import React, { useState, useEffect } from 'react';
import ExcelJS from 'exceljs';
import { Loader2, Download, Play, Calendar } from 'lucide-react';

export default function AdminPayrollEngine({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [payrolls, setPayrolls] = useState<any[]>([]);
  const [payrollMonth, setPayrollMonth] = useState(new Date().getMonth() + 1);
  const [payrollYear, setPayrollYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    handleFetchPayroll();
  }, [payrollMonth, payrollYear, token]);

  const handleFetchPayroll = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/payroll?month=${payrollMonth}&year=${payrollYear}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setPayrolls(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch payroll', err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePayroll = async () => {
    try {
      setGenerating(true);
      const res = await fetch(`${backendUrl}/api/payroll/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ month: payrollMonth, year: payrollYear })
      });
      const data = await res.json();
      if (data.success) {
        alert('Payroll generated successfully!');
        handleFetchPayroll();
      } else {
        alert(data.error || 'Failed to generate payroll');
      }
    } catch (err) {
      console.error('Failed to generate payroll', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleExportExcel = async () => {
    if (payrolls.length === 0) return;

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Payroll');

    sheet.columns = [
      { header: 'Employee Name', key: 'name', width: 25 },
      { header: 'Employee ID', key: 'empId', width: 15 },
      { header: 'Month', key: 'month', width: 15 },
      { header: 'Year', key: 'year', width: 10 },
      { header: 'Base Salary', key: 'baseSalary', width: 15 },
      { header: 'Total Days In Month', key: 'totalDaysInMonth', width: 20 },
      { header: 'Present Days', key: 'presentDays', width: 15 },
      { header: 'Paid Holidays', key: 'paidHolidays', width: 15 },
      { header: 'Paid Leaves (Sick)', key: 'paidLeaves', width: 20 },
      { header: 'Unpaid Leaves', key: 'unpaidLeaves', width: 15 },
      { header: 'Total Payable Days', key: 'totalPayableDays', width: 20 },
      { header: 'Final Calculated Salary', key: 'calculatedSalary', width: 25 }
    ];

    // Styling header
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF333333' } };

    payrolls.forEach((p, index) => {
      if (!p.employeeId) return;
      const empStatus = p.employeeId.status ? p.employeeId.status.toLowerCase() : '';
      if (empStatus !== 'active') return;
      
      const row = sheet.addRow({
        name: `${p.employeeId?.firstName || ''} ${p.employeeId?.lastName || ''}`.trim() || 'Unknown Employee',
        empId: p.employeeId?.empId || 'N/A',
        month: p.month,
        year: p.year,
        baseSalary: p.baseSalary,
        totalDaysInMonth: p.totalDaysInMonth,
        presentDays: p.presentDays,
        paidHolidays: p.paidHolidays,
        paidLeaves: p.paidLeaves,
        unpaidLeaves: p.unpaidLeaves,
        totalPayableDays: p.totalPayableDays,
        calculatedSalary: p.calculatedSalary
      });

      // Alternating row colors
      if (index % 2 === 0) {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
      }
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Payroll_${payrollMonth}_${payrollYear}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h2 className="text-2xl font-bold text-yellow-500">Payroll Engine</h2>
          <p className="text-zinc-400 text-sm mt-1">Generate and review monthly payrolls for all employees.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-zinc-800 p-1.5 rounded-lg border border-zinc-700">
            <Calendar className="w-4 h-4 text-zinc-400 ml-2" />
            <select 
              value={payrollMonth} 
              onChange={e => setPayrollMonth(parseInt(e.target.value))} 
              className="bg-transparent text-sm text-white focus:outline-none cursor-pointer py-1"
            >
              {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                <option key={m} value={m} className="bg-zinc-900">{new Date(0, m - 1).toLocaleString('default', { month: 'long' })}</option>
              ))}
            </select>
            <span className="text-zinc-600">|</span>
            <input 
              type="number" 
              min="2000" 
              value={payrollYear} 
              onChange={e => setPayrollYear(parseInt(e.target.value))} 
              className="bg-transparent text-sm text-white focus:outline-none w-16 pl-1" 
            />
          </div>

          <button 
            onClick={handleGeneratePayroll} 
            disabled={generating} 
            className="bg-yellow-500 hover:bg-yellow-400 text-black px-4 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
          >
            {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
            Run Payroll Engine
          </button>

          <button 
            onClick={handleExportExcel} 
            className="bg-green-600 hover:bg-green-500 text-white px-4 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-yellow-500" /></div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900">
          <table className="w-full text-left text-sm text-zinc-300">
            <thead className="text-xs uppercase bg-zinc-800/80 text-zinc-400 border-b border-zinc-700">
              <tr>
                <th className="px-6 py-4">Employee</th>
                <th className="px-4 py-4">Base Salary</th>
                <th className="px-4 py-4 text-center">Present</th>
                <th className="px-4 py-4 text-center">Holidays</th>
                <th className="px-4 py-4 text-center">Paid Leaves</th>
                <th className="px-4 py-4 text-center">Unpaid Leaves</th>
                <th className="px-4 py-4 text-center text-yellow-500/80">Payable Days</th>
                <th className="px-6 py-4 text-right text-yellow-500">Final Salary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {payrolls.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-zinc-500">
                    <p className="mb-2">No payroll data found for this month.</p>
                    <p className="text-xs">Click &quot;Run Payroll Engine&quot; to generate records.</p>
                  </td>
                </tr>
              ) : (
                payrolls.filter(p => {
                  if (!p.employeeId) return false;
                  const status = p.employeeId.status ? p.employeeId.status.toLowerCase() : '';
                  return status === 'active';
                }).map(p => (
                  <tr key={p._id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-semibold text-white">
                      {p.employeeId?.firstName} {p.employeeId?.lastName}
                    </td>
                    <td className="px-4 py-4">₹{p.baseSalary?.toLocaleString() || 0}</td>
                    <td className="px-4 py-4 text-center font-medium">{p.presentDays}</td>
                    <td className="px-4 py-4 text-center text-blue-400">{p.paidHolidays}</td>
                    <td className="px-4 py-4 text-center text-green-400">{p.paidLeaves}</td>
                    <td className="px-4 py-4 text-center text-red-400">{p.unpaidLeaves}</td>
                    <td className="px-4 py-4 text-center font-bold text-white bg-zinc-800/30">
                      {p.totalPayableDays} <span className="text-zinc-500 text-xs font-normal">/ {p.totalDaysInMonth}</span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-lg text-yellow-500">
                      ₹{p.calculatedSalary?.toLocaleString() || 0}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
