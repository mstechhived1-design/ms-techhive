'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Users, IndianRupee, CalendarOff, CheckSquare, Sparkles, Calendar } from 'lucide-react';

export default function AdminTrackerOverview({ token, backendUrl }: { token: string, backendUrl: string }) {
  const [loading, setLoading] = useState(true);
  
  // Stats
  const [totalEmployees, setTotalEmployees] = useState(0);
  const [totalSalary, setTotalSalary] = useState(0);
  const [leavesToday, setLeavesToday] = useState(0);
  const [tasksAssigned, setTasksAssigned] = useState(0);
  const [festivalsThisMonth, setFestivalsThisMonth] = useState(0);

  // Date Filter (Default to current month and year)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedDateStr, setSelectedDateStr] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchStats();
  }, [token, selectedMonth, selectedYear, selectedDateStr]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      // Fetch all required data concurrently
      const [empRes, salaryRes, leaveRes, taskRes, holidayRes] = await Promise.all([
        fetch(`${backendUrl}/api/employees`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/salary/all`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/leaves`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/tasks`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${backendUrl}/api/holidays`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      const empData = await empRes.json();
      const salaryData = await salaryRes.json();
      const leaveData = await leaveRes.json();
      const taskData = await taskRes.json();
      const holidayData = await holidayRes.json();

      // 1. Employees Count
      if (empData.success) {
        setTotalEmployees(empData.data.length);
      }

      // 2. Total Salary to Pay (calculated for all employees in the salary data)
      if (salaryData.success) {
        let total = 0;
        salaryData.employees.forEach((emp: any) => {
          const base = emp.salaryStructure?.baseSalary || 0;
          const allowances = emp.salaryStructure?.allowances || 0;
          const deductions = emp.salaryStructure?.deductions || 0;
          total += (base + allowances - deductions);
        });
        setTotalSalary(total);
      }

      // 3. Leaves on Selected Date
      if (leaveData.success) {
        const targetDate = new Date(selectedDateStr);
        targetDate.setHours(0,0,0,0);
        
        const currentLeaves = leaveData.data.filter((l: any) => {
          if (l.status !== 'Approved') return false;
          const start = new Date(l.startDate);
          start.setHours(0,0,0,0);
          const end = new Date(l.endDate);
          end.setHours(23,59,59,999);
          
          return targetDate >= start && targetDate <= end;
        });
        setLeavesToday(currentLeaves.length);
      }

      // 4. Tasks Assigned in Selected Month/Year
      if (taskData.success) {
        const monthlyTasks = taskData.data.filter((t: any) => {
          const d = new Date(t.createdAt || t.dueDate || new Date());
          return (d.getMonth() + 1) === selectedMonth && d.getFullYear() === selectedYear;
        });
        setTasksAssigned(monthlyTasks.length);
      }

      // 5. Festivals in Selected Month/Year
      if (holidayData.success) {
        const monthlyHolidays = holidayData.data.filter((h: any) => {
          const d = new Date(h.date);
          return (d.getMonth() + 1) === selectedMonth && d.getFullYear() === selectedYear;
        });
        setFestivalsThisMonth(monthlyHolidays.length);
      }

    } catch (err) {
      console.error('Error fetching overview stats', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Date Filters */}
      <div className="bg-zinc-900/50 border border-zinc-800 p-2 md:p-3 rounded-2xl flex flex-col sm:flex-row items-center gap-2 shadow-xl backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="bg-yellow-500/20 p-1.5 rounded-lg">
            <Calendar className="w-4 h-4 text-yellow-500" />
          </div>
          <h2 className="text-lg font-bold text-white">Master Overview Filter</h2>
        </div>
        
        <div className="flex-1 flex flex-wrap items-center gap-4 justify-end">
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Specific Date (Leaves)</label>
            <input 
              type="date" 
              value={selectedDateStr}
              onChange={e => {
                setSelectedDateStr(e.target.value);
                // Also sync month/year if they change the date completely
                const d = new Date(e.target.value);
                if (!isNaN(d.getTime())) {
                  setSelectedMonth(d.getMonth() + 1);
                  setSelectedYear(d.getFullYear());
                }
              }}
              className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded-lg px-2 py-1.5 focus:border-yellow-500 focus:outline-none"
            />
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider">Month (Tasks/Holidays)</label>
            <div className="flex gap-2">
              <select 
                value={selectedMonth} 
                onChange={e => setSelectedMonth(parseInt(e.target.value))}
                className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded-lg px-2 py-1.5 focus:border-yellow-500 focus:outline-none"
              >
                {Array.from({length: 12}, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>{new Date(0, m - 1).toLocaleString('default', { month: 'short' })}</option>
                ))}
              </select>
              <input 
                type="number" 
                value={selectedYear} 
                onChange={e => setSelectedYear(parseInt(e.target.value))}
                className="bg-zinc-800 border border-zinc-700 text-white text-xs rounded-lg px-2 py-1.5 w-16 focus:border-yellow-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Loader2 className="w-10 h-10 animate-spin text-yellow-500" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-4">
          
          {/* Card 1: Total Employees */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-lg relative overflow-hidden group hover:border-blue-500/50 transition-colors">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-xl group-hover:bg-blue-500/20 transition-all"></div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">Total Employees</p>
                <h3 className="text-4xl font-bold text-white">{totalEmployees}</h3>
              </div>
              <div className="bg-blue-500/20 p-3 rounded-xl border border-blue-500/30">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
            </div>
            <div className="text-xs text-zinc-500">Active members across all departments</div>
          </div>

          {/* Card 2: Total Salary */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-lg relative overflow-hidden group hover:border-green-500/50 transition-colors">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-500/10 rounded-full blur-xl group-hover:bg-green-500/20 transition-all"></div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">Total Monthly Payroll</p>
                <h3 className="text-3xl font-bold text-white">₹{totalSalary.toLocaleString()}</h3>
              </div>
              <div className="bg-green-500/20 p-3 rounded-xl border border-green-500/30">
                <IndianRupee className="w-6 h-6 text-green-400" />
              </div>
            </div>
            <div className="text-xs text-zinc-500">Expected net payout before advance deductions</div>
          </div>

          {/* Card 3: Leaves Today */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-lg relative overflow-hidden group hover:border-red-500/50 transition-colors">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-red-500/10 rounded-full blur-xl group-hover:bg-red-500/20 transition-all"></div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">Approved Leaves</p>
                <h3 className="text-4xl font-bold text-white">{leavesToday}</h3>
              </div>
              <div className="bg-red-500/20 p-3 rounded-xl border border-red-500/30">
                <CalendarOff className="w-6 h-6 text-red-400" />
              </div>
            </div>
            <div className="text-xs text-zinc-500">For selected date: <span className="text-white">{new Date(selectedDateStr).toLocaleDateString()}</span></div>
          </div>

          {/* Card 4: Tasks Assigned */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-lg relative overflow-hidden group hover:border-yellow-500/50 transition-colors">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-yellow-500/10 rounded-full blur-xl group-hover:bg-yellow-500/20 transition-all"></div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">Tasks Assigned</p>
                <h3 className="text-4xl font-bold text-white">{tasksAssigned}</h3>
              </div>
              <div className="bg-yellow-500/20 p-3 rounded-xl border border-yellow-500/30">
                <CheckSquare className="w-6 h-6 text-yellow-400" />
              </div>
            </div>
            <div className="text-xs text-zinc-500">For selected month: <span className="text-white">{new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'short' })} {selectedYear}</span></div>
          </div>

          {/* Card 5: Festivals */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-800 p-4 rounded-xl shadow-lg relative overflow-hidden group hover:border-purple-500/50 transition-colors">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-xl group-hover:bg-purple-500/20 transition-all"></div>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-zinc-400 text-sm font-medium mb-1">Festivals / Holidays</p>
                <h3 className="text-4xl font-bold text-white">{festivalsThisMonth}</h3>
              </div>
              <div className="bg-purple-500/20 p-3 rounded-xl border border-purple-500/30">
                <Sparkles className="w-6 h-6 text-purple-400" />
              </div>
            </div>
            <div className="text-xs text-zinc-500">For selected month: <span className="text-white">{new Date(0, selectedMonth - 1).toLocaleString('default', { month: 'short' })} {selectedYear}</span></div>
          </div>

        </div>
      )}
    </div>
  );
}
