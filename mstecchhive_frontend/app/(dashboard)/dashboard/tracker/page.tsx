'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LayoutDashboard, Activity, Settings, Clock, Users, CalendarOff, Sparkles, CheckSquare, MessageSquare, DollarSign } from 'lucide-react';

import AdminTrackerOverview from '@/components/tracker/AdminTrackerOverview';
import { getApiUrl } from '@/lib/config/env';
import AdminWorkStatusView from '@/components/tracker/AdminWorkStatusView';
import AdminSalaryManagement from '@/components/tracker/AdminSalaryManagement';
import AdminOvertimeManagement from '@/components/tracker/AdminOvertimeManagement';
import AdminEmployeeStatus from '@/components/tracker/AdminEmployeeStatus';
import AdminLeavesView from '@/components/tracker/AdminLeavesView';
import AdminHolidaysView from '@/components/tracker/AdminHolidaysView';
import AdminTasksView from '@/components/tracker/AdminTasksView';
import AdminChatView from '@/components/tracker/AdminChatView';
import AdminPayrollEngine from '@/components/tracker/AdminPayrollEngine';
import AdminCompanyDetails from '@/components/tracker/AdminCompanyDetails';
import AdminAttendanceView from '@/components/tracker/AdminAttendanceView';
import { io, Socket } from 'socket.io-client';

export default function TrackerAdminDashboard() {
  const [activeTab, _setActiveTab] = useState('Overview');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam) {
      _setActiveTab(decodeURIComponent(tabParam));
    } else {
      const saved = localStorage.getItem('adminTrackerTab');
      if (saved) _setActiveTab(saved);
    }
  }, []);

  const setActiveTab = (tab: string) => {
    _setActiveTab(tab);
    localStorage.setItem('adminTrackerTab', tab);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
  };
  const [token, setToken] = useState('');
  const [backendUrl, setBackendUrl] = useState('');
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  const [notification, setNotification] = useState<string | null>(null);

  useEffect(() => {
    // In a real app, you might use your dashboard's global auth context
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    if (!storedToken) {
      router.push('/login');
      return;
    }
    setToken(storedToken);
    if (storedUser) setUser(JSON.parse(storedUser));
    const url = getApiUrl().replace(/\/api$/, '');
    setBackendUrl(url);

    // Socket.io connection for real-time attendance notifications
    const newSocket = io(url);
    newSocket.on('attendanceTaken', (data: any) => {
      const timeStr = new Date(data.time).toLocaleTimeString();
      setNotification(`${data.employeeName} has ${data.status === 'Check-In' ? 'checked in' : 'checked out'} at ${timeStr}`);
      setTimeout(() => setNotification(null), 5000); // Hide after 5 seconds
    });

    return () => {
      newSocket.close();
    };
  }, [router]);

  const tabs = [
    { name: 'Overview', icon: LayoutDashboard },
    { name: 'Work Updates', icon: Activity },
    { name: 'Salary & Advances', icon: DollarSign },
    { name: 'Employee Status', icon: Users },
    { name: 'Pending Leaves', icon: CalendarOff },
    { name: 'Holidays', icon: Sparkles },
    { name: 'Tasks', icon: CheckSquare },
    { name: 'Payroll Engine', icon: Settings },
    { name: 'Shift Management', icon: Clock },
    { name: 'Company Details', icon: Settings },
    { name: 'Attendance', icon: Activity }
  ];

  if (!token) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Employee Tracker Admin
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage payrolls, attendance, tasks, and team messages.</p>
        </div>
        <Link href="/dashboard" className="px-4 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-yellow-500 hover:bg-zinc-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap">
          <span className="hidden md:inline">Back to My Dashboard</span>
          <span className="md:hidden">Dashboard</span>
        </Link>
      </div>

      {notification && (
        <div className="fixed top-4 right-4 bg-zinc-900 border border-yellow-500/50 text-white px-6 py-4 rounded-xl shadow-2xl z-50 flex items-center gap-3 transform transition-all duration-300 translate-y-0 opacity-100">
          <div className="w-10 h-10 bg-yellow-500/10 rounded-full flex items-center justify-center">
             <Sparkles className="w-5 h-5 text-yellow-500" />
          </div>
          <div>
            <h4 className="font-bold text-yellow-500">Live Update</h4>
            <p className="text-sm text-zinc-300">{notification}</p>
          </div>
        </div>
      )}

      <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-2 overflow-x-auto scrollbar-none">
        <div className="flex gap-1.5 min-w-max">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.name;
          return (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                isActive 
                  ? 'bg-yellow-500 text-black' 
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              {tab.name}
            </button>
          );
        })}
        </div>
      </div>

      <div className="mt-4">
        {activeTab === 'Overview' && <AdminTrackerOverview token={token} backendUrl={backendUrl} />}
        {activeTab === 'Work Updates' && <AdminWorkStatusView token={token} backendUrl={backendUrl} />}
        {activeTab === 'Salary & Advances' && <AdminSalaryManagement token={token} backendUrl={backendUrl} />}
        {activeTab === 'Employee Status' && <AdminEmployeeStatus token={token} backendUrl={backendUrl} />}
        {activeTab === 'Pending Leaves' && <AdminLeavesView token={token} backendUrl={backendUrl} />}
        {activeTab === 'Holidays' && <AdminHolidaysView token={token} backendUrl={backendUrl} />}
        {activeTab === 'Tasks' && <AdminTasksView token={token} backendUrl={backendUrl} />}
        {activeTab === 'Payroll Engine' && <AdminPayrollEngine token={token} backendUrl={backendUrl} />}
        {activeTab === 'Company Details' && <AdminCompanyDetails token={token} backendUrl={backendUrl} />}
        {activeTab === 'Attendance' && <AdminAttendanceView token={token} backendUrl={backendUrl} />}
        {activeTab === 'Shift Management' && (
          <div className="bg-card border border-border rounded-xl p-8 text-center mt-8 max-w-2xl mx-auto">
            <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-4">Shift Management</h2>
            <p className="text-muted-foreground mb-6">Define working hours, grace periods, and assign shifts to employees.</p>
            <Link href="/dashboard/shifts">
              <button className="bg-yellow-500 text-black px-6 py-3 rounded-lg font-bold hover:bg-yellow-400 transition-colors">
                Go to Shift Settings
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
