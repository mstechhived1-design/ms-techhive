/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { getApiUrl } from '@/lib/config/env';
import WorkStatusView from '@/components/tracker/WorkStatusView';
import SalaryView from '@/components/tracker/SalaryView';
import OvertimeView from '@/components/tracker/OvertimeView';
import { LogoutConfirmModal } from '@/components/ui/LogoutConfirmModal';
import { EmployeeProfileView } from '@/components/employee/EmployeeProfileView';
import { NotificationPrompt } from '@/components/ui/NotificationPrompt';
import { NotificationPanel, NotificationBell } from '@/components/ui/NotificationPanel';
import { NotificationProvider, useNotifications } from '@/contexts/NotificationContext';
import { usePermissions } from '@/hooks/usePermissions';

import CustomToast from '@/components/ui/CustomToast';
import { Paperclip, Send, Loader2, ArrowLeft, SmilePlus, MoreVertical, Pencil, Trash2, Copy, Download, Check, CheckCheck, X, FileText, FileSpreadsheet, Image as ImageIcon, File } from 'lucide-react';

// ─── Chat Helpers ─────────────────────────────────────────────────────────────
const CHAT_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '👏'];
const MAX_MSG_CHARS = 2000;
const MODIFY_WINDOW = 15 * 60 * 1000;
function chatFormatTime(d: string) { return new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }); }
function chatIsImage(url: string) { return /\.(jpeg|jpg|gif|png|webp)$/i.test(url); }
function chatGetFileName(url: string) { try { return decodeURIComponent(url.split('/').pop()?.split('?')[0] || 'file'); } catch { return 'file'; } }
function chatFileIcon(url: string) {
  if (chatIsImage(url)) return <ImageIcon className="w-4 h-4" />;
  if (/\.pdf$/i.test(url)) return <FileText className="w-4 h-4 text-red-400" />;
  if (/\.(xls|xlsx|csv)$/i.test(url)) return <FileSpreadsheet className="w-4 h-4 text-green-400" />;
  return <File className="w-4 h-4 text-zinc-400" />;
}
function chatCanModify(createdAt: string) { return Date.now() - new Date(createdAt).getTime() < MODIFY_WINDOW; }

// ─── Attendance Calendar Component ─────────────────────────────────────────────
interface AttendanceCalendarProps {
  allAttendance: any[];
  leaves: any[];
  workStatuses: any[];
  userShift?: any;
}

function AttendanceCalendar({ allAttendance, leaves, workStatuses, userShift }: AttendanceCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<any | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Navigation
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedDay(null);
  };

  const nextMonth = () => {
    // Prevent going past current month/year
    const today = new Date();
    if (year === today.getFullYear() && month >= today.getMonth()) return;
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedDay(null);
  };

  // Days calculations
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday, etc.

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Generate calendar days
  const calendarCells = [];
  // Empty cells for offset
  for (let i = 0; i < firstDayIndex; i++) {
    calendarCells.push(null);
  }
  // Days of the month
  for (let d = 1; d <= daysInMonth; d++) {
    calendarCells.push(new Date(year, month, d));
  }

  const getDayDetails = (date: Date) => {
    const localDateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

    // Find attendance - Compare local year, month, date to avoid timezone shift issues
    const att = allAttendance.find(a => {
      const aDateObj = new Date(a.date);
      return aDateObj.getFullYear() === date.getFullYear() &&
             aDateObj.getMonth() === date.getMonth() &&
             aDateObj.getDate() === date.getDate();
    });

    // Find leave
    const leave = leaves.find(l => {
      const start = new Date(l.startDate);
      const end = new Date(l.endDate);
      // set hours to midnight for precise comparison
      start.setHours(0,0,0,0);
      end.setHours(23,59,59,999);
      return date >= start && date <= end;
    });

    // Find work progress - Compare local year, month, date
    const ws = workStatuses.find(w => {
      const wDateObj = new Date(w.date);
      return wDateObj.getFullYear() === date.getFullYear() &&
             wDateObj.getMonth() === date.getMonth() &&
             wDateObj.getDate() === date.getDate();
    });

    const isSunday = date.getDay() === 0;
    const isSaturday = date.getDay() === 6;
    const isWeekend = isSunday || isSaturday;

    return {
      date,
      dateStr: localDateStr,
      attendance: att,
      leave,
      workStatus: ws,
      isWeekend,
    };
  };

  return (
    <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-4 sm:p-6 shadow-xl mt-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-yellow-500 flex items-center gap-2">
             Attendance Calendar
          </h2>
          <p className="text-xs text-zinc-400 mt-1">Track check-ins, leaves, and daily progress percentages</p>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button
            onClick={prevMonth}
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white hover:bg-zinc-800 transition-colors"
          >
            &larr; Prev
          </button>
          <span className="text-sm font-bold text-white min-w-[120px] text-center">
            {monthNames[month]} {year}
          </span>
          <button
            onClick={nextMonth}
            disabled={year === new Date().getFullYear() && month >= new Date().getMonth()}
            className="px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-white hover:bg-zinc-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          >
            Next &rarr;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar Grid */}
        <div className="lg:col-span-2">
          {/* Weekdays Header */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-zinc-500 mb-2">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {calendarCells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} className="aspect-square bg-zinc-950/10 rounded-lg border border-zinc-950/20"></div>;
              }

              const details = getDayDetails(cell);
              const isToday = cell.toDateString() === new Date().toDateString();
              const isFuture = cell > new Date();

              // Determine styling
              let cellClass = "bg-zinc-900/40 border border-zinc-800/60 text-zinc-400";
              let statusText = "";
              let dotColor = "";

              if (isFuture) {
                cellClass = "bg-zinc-900/10 border border-zinc-900/20 text-zinc-700 cursor-not-allowed";
              } else if (details.leave) {
                // Leaf recorded
                const isApproved = details.leave.status === 'Approved';
                cellClass = isApproved 
                  ? "bg-indigo-950/30 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-900/30"
                  : "bg-indigo-950/10 border border-indigo-500/20 border-dashed text-indigo-400/80 hover:bg-indigo-900/20";
                statusText = details.leave.status === 'Approved' ? 'On Leave' : 'Leave Pending';
                dotColor = "bg-indigo-500";
              } else if (details.attendance) {
                const progress = details.workStatus?.workProgressPercent || 0;
                const isPaid = progress >= 35;
                const isCheckedInOnly = details.attendance.checkInTime && !details.attendance.checkOutTime;
                
                if (isCheckedInOnly) {
                  cellClass = "bg-emerald-950/30 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-900/30";
                  statusText = "Checked-in";
                  dotColor = "bg-emerald-500";
                } else if (isPaid) {
                  cellClass = "bg-emerald-950/30 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-900/30";
                  statusText = "Present";
                  dotColor = "bg-emerald-500";
                } else {
                  cellClass = "bg-amber-950/30 border border-amber-500/30 text-amber-400 hover:bg-amber-900/30";
                  statusText = "Unpaid (<35%)";
                  dotColor = "bg-amber-500";
                }
              } else if (!details.isWeekend) {
                // Past weekday, no attendance or leave -> Absent
                cellClass = "bg-rose-950/20 border border-rose-500/20 text-rose-400 hover:bg-rose-900/20";
                statusText = "Absent";
                dotColor = "bg-rose-500";
              } else {
                // Weekend
                cellClass = "bg-zinc-900/30 border border-zinc-800/40 text-zinc-500 hover:bg-zinc-800/30";
                statusText = "Weekend";
              }

              return (
                <button
                  key={`day-${cell.getDate()}`}
                  disabled={isFuture}
                  type="button"
                  onClick={() => setSelectedDay(details)}
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${cellClass} ${isToday ? 'ring-2 ring-yellow-500' : ''}`}
                >
                  <span className="text-sm font-bold">{cell.getDate()}</span>
                  {dotColor && (
                    <span className={`w-1.5 h-1.5 rounded-full ${dotColor} mt-1`}></span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Details Panel */}
        <div className="bg-zinc-900/30 border border-zinc-800 rounded-xl p-4 flex flex-col justify-between min-h-[250px]">
          {selectedDay ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                <h3 className="font-bold text-white text-sm">
                  {new Date(selectedDay.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                </h3>
                {selectedDay.isWeekend && (
                  <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">Weekend</span>
                )}
              </div>

              {selectedDay.leave ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500">Status</span>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-semibold ${selectedDay.leave.status === 'Approved' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
                      {selectedDay.leave.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-500 block mb-1">Leave Type</span>
                    <p className="text-sm text-white font-medium">{selectedDay.leave.type} Leave</p>
                  </div>
                  <div>
                    <span className="text-xs text-zinc-500 block mb-1">Reason</span>
                    <p className="text-xs text-zinc-300 italic bg-zinc-950/50 p-2 rounded-md border border-zinc-800">
                      "{selectedDay.leave.reason}"
                    </p>
                  </div>
                </div>
              ) : selectedDay.attendance ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500">Attendance</span>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-semibold ${selectedDay.attendance.checkInTime && !selectedDay.attendance.checkOutTime ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                      {selectedDay.attendance.checkInTime && !selectedDay.attendance.checkOutTime ? 'Checked-in' : 'Present'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 bg-zinc-950/50 p-2.5 rounded-xl border border-zinc-800 text-center">
                    <div>
                      <span className="text-[10px] text-zinc-500 block">Check-In</span>
                      <span className="text-xs text-white font-semibold">
                        {selectedDay.attendance.checkInTime ? new Date(selectedDay.attendance.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '--:--'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-zinc-500 block">Check-Out</span>
                      <span className="text-xs text-white font-semibold">
                        {selectedDay.attendance.checkOutTime ? new Date(selectedDay.attendance.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '--:--'}
                      </span>
                    </div>
                  </div>

                  {selectedDay.attendance.totalWorkingHours && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-zinc-500">Duration</span>
                      <span className="text-xs text-white font-semibold">{selectedDay.attendance.totalWorkingHours} Hrs</span>
                    </div>
                  )}

                  {(selectedDay.attendance.employeeId?.shift?.name || userShift?.name) && (
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-zinc-500">Shift</span>
                      <span className="text-xs text-yellow-500 font-semibold">
                        {selectedDay.attendance.employeeId?.shift?.name || userShift?.name} ({selectedDay.attendance.employeeId?.shift?.startTime || userShift?.startTime} - {selectedDay.attendance.employeeId?.shift?.endTime || userShift?.endTime})
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center border-t border-zinc-800/60 pt-3">
                    <span className="text-xs text-zinc-500">Work Progress</span>
                    <span className={`text-xs px-2 py-0.5 rounded-md font-semibold ${selectedDay.workStatus?.workProgressPercent >= 35 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                      {selectedDay.workStatus?.workProgressPercent !== undefined ? `${selectedDay.workStatus.workProgressPercent}%` : 'Not Graded (0%)'}
                    </span>
                  </div>

                  {selectedDay.workStatus?.eveningReport && (
                    <div>
                      <span className="text-xs text-zinc-500 block mb-1">Evening Report</span>
                      <p className="text-xs text-zinc-300 bg-zinc-950/40 p-2 rounded-md border border-zinc-850 max-h-24 overflow-y-auto">
                        {selectedDay.workStatus.eveningReport}
                      </p>
                    </div>
                  )}
                </div>
              ) : !selectedDay.isWeekend ? (
                <div className="text-center py-6">
                  <span className="text-2xl block mb-2">⚠️</span>
                  <h4 className="font-bold text-rose-400">Absent</h4>
                  <p className="text-xs text-zinc-500 mt-1">No check-in or leave recorded for this working day.</p>
                </div>
              ) : (
                <div className="text-center py-6">
                  <span className="text-2xl block mb-2">🏡</span>
                  <h4 className="font-bold text-zinc-400">Weekend</h4>
                  <p className="text-xs text-zinc-500 mt-1">Regular weekly off-day.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center py-12 text-zinc-500 my-auto">
              <span className="text-3xl mb-2">📅</span>
              <p className="text-xs font-semibold">Select a date in the calendar to view full attendance & report details.</p>
            </div>
          )}

          {/* Color legend */}
          <div className="border-t border-zinc-800/60 pt-3 mt-4">
            <span className="text-[10px] text-zinc-500 font-semibold uppercase tracking-wider block mb-2">Legend</span>
            <div className="grid grid-cols-2 gap-2 text-[10px] text-zinc-400">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-emerald-500/20 border border-emerald-500/30"></span>
                <span>Present (&ge;35%) / Checked-in</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-amber-500/20 border border-amber-500/30"></span>
                <span>Unpaid (&lt;35%)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-indigo-500/20 border border-indigo-500/30"></span>
                <span>Leave</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-rose-500/20 border border-rose-500/30"></span>
                <span>Absent</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function EmployeeDashboard() {
  usePermissions();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [allAttendance, setAllAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [workStatuses, setWorkStatuses] = useState<any[]>([]);
  const [activeTab, _setActiveTab] = useState('Overview');

  useEffect(() => {
    const saved = localStorage.getItem('employeeTrackerTab');
    if (saved) _setActiveTab(saved);
  }, []);

  const setActiveTab = (tab: string) => {
    _setActiveTab(tab);
    localStorage.setItem('employeeTrackerTab', tab);
  };
  const tabs = ['Overview', 'Work Updates', 'Salary & Advances', 'Overtime', 'Leaves', 'Tasks', 'Messaging'];
  
  // Leave Form State
  const [leaveStart, setLeaveStart] = useState('');
  const [leaveEnd, setLeaveEnd] = useState('');
  const [leaveType, setLeaveType] = useState('Casual');
  const [leaveReason, setLeaveReason] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [workHandoverEmployee, setWorkHandoverEmployee] = useState('');
  const [leaveDuration, setLeaveDuration] = useState('Full Day');
  const [leaveSession, setLeaveSession] = useState('N/A');
  
  const [selectedLeave, setSelectedLeave] = useState<any | null>(null);
  const [showLeaveDetailsModal, setShowLeaveDetailsModal] = useState(false);
  
  const [lat, setLat] = useState<number | null>(null);
  const [lon, setLon] = useState<number | null>(null);
  const [locationError, setLocationError] = useState<string>('');

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);


  // Socket & Chat/Task State
  const [socket, setSocket] = useState<Socket | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [colleagues, setColleagues] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [chatFiles, setChatFiles] = useState<File[]>([]);
  const [chatSending, setChatSending] = useState(false);
  // Chat advanced state
  const [chatEditingMsg, setChatEditingMsg] = useState<any>(null);
  const [chatEditContent, setChatEditContent] = useState('');
  const [chatDeleteTarget, setChatDeleteTarget] = useState<any>(null);
  const [chatSelectMode, setChatSelectMode] = useState(false);
  const [chatSelectedIds, setChatSelectedIds] = useState<Set<string>>(new Set());
  const [chatReactionTarget, setChatReactionTarget] = useState<string | null>(null);
  const [chatContextMenu, setChatContextMenu] = useState<{ msgId: string; x: number; y: number } | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatFileInputRef = useRef<HTMLInputElement>(null);
  const chatTextareaRef = useRef<HTMLTextAreaElement>(null);
  const chatScrollToBottom = useCallback(() => { setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80); }, []);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();
  const [isCameraOn, setIsCameraOn] = useState(false);

  // Check-in location tracking
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [checkInLocationFetched, setCheckInLocationFetched] = useState(false);
  const [checkInLocationError, setCheckInLocationError] = useState('');
  const [checkInAddress, setCheckInAddress] = useState('');
  const [checkInLat, setCheckInLat] = useState<number | null>(null);
  const [checkInLon, setCheckInLon] = useState<number | null>(null);

  const fetchLocationForCheckIn = async () => {
    setIsFetchingLocation(true);
    setCheckInLocationError('');
    setCheckInLocationFetched(false);
    try {
      const pos = await getPosition();
      setCheckInLat(pos.coords.latitude);
      setCheckInLon(pos.coords.longitude);
      
      let addressStr = '';
      try {
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&format=json`, {
          headers: { 'Accept-Language': 'en-US,en;q=0.9' }
        });
        const geoData = await geoRes.json();
        if (geoData && geoData.display_name) {
          addressStr = geoData.display_name;
        }
      } catch (err) {
        console.warn('Reverse geocoding failed', err);
      }
      setCheckInAddress(addressStr);
      setCheckInLocationFetched(true);
    } catch (err: any) {
      console.error('Error fetching location: ', err);
      setCheckInLocationError('Location permissions are required to check in. Please enable location access in your browser settings.');
    } finally {
      setIsFetchingLocation(false);
    }
  };

  useEffect(() => {
    const userData = localStorage.getItem('tracker_user');
    const token = localStorage.getItem('tracker_token');
    
    if (!token || !userData) {
      router.push('/login');
      return;
    }
    
    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);
    fetchHistory(token);
    fetchTasks(token);
    fetchColleagues(token);
    fetchLeaves(token);
    fetchWorkStatuses(token);

    // Initialize Socket.io — only on localhost (Vercel serverless doesn't support WebSockets)
    const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    let newSocket: Socket | null = null;

    if (isLocalhost) {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      newSocket = io(backendUrl, {
        transports: ['polling', 'websocket'],
        reconnectionAttempts: 3,
        timeout: 8000,
      });
      setSocket(newSocket);

      newSocket.on('connect', () => {
        newSocket!.emit('employee:join', parsedUser._id);
      });

      newSocket.on('newMessage', (msg: any) => {
        setMessages(prev => { if (prev.find((m: any) => m._id === msg._id)) return prev; return [...prev, msg]; });
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);

        if ('Notification' in window && Notification.permission === 'granted') {
          if (document.hidden || msg.senderId !== parsedUser._id) {
            new Notification(`New message from ${msg.senderName || 'Colleague'}`, {
              body: msg.content || 'Sent an attachment',
              icon: '/logo/tortoise.svg'
            });
          }
        }
      });
      newSocket.on('messageEdited', (updated: any) => { setMessages(prev => prev.map((m: any) => m._id === updated._id ? updated : m)); });
      newSocket.on('messageDeleted', ({ id, isDeleted }: any) => { setMessages(prev => prev.map((m: any) => m._id === id ? { ...m, isDeleted, content: '', fileUrls: [] } : m)); });
      newSocket.on('messageReacted', (updated: any) => { setMessages(prev => prev.map((m: any) => m._id === updated._id ? updated : m)); });

      newSocket.on('newTask', () => {
        fetchTasks(token);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('New Task Assigned', {
            body: 'A new task has been assigned to you.',
            icon: '/logo/tortoise.svg'
          });
        }
      });
    }

    return () => {
      if (newSocket) newSocket.close();
    };
  }, [router]);

  useEffect(() => {
    if (activeTab === 'Leaves') {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setLat(position.coords.latitude);
            setLon(position.coords.longitude);
            setLocationError('');
          },
          (error) => {
            console.error('Error fetching location: ', error);
            setLocationError('Location permission is required to apply for leave. Please enable location access in your browser settings.');
          },
          { enableHighAccuracy: true }
        );
      } else {
        setLocationError('Geolocation is not supported by your browser.');
      }
    }
  }, [activeTab]);

  const fetchHistory = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/attendance/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAllAttendance(data.data);
        setHistory(data.data.slice(0, 5)); // show recent 5
      }
    } catch (err) {
      console.error('Failed to fetch history', err);
    }
  };

  const fetchLeaves = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/leaves`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setLeaves(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch leaves', err);
    }
  };

  const fetchWorkStatuses = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/work-status/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setWorkStatuses(data.workStatuses || []);
      }
    } catch (err) {
      console.error('Failed to fetch work statuses', err);
    }
  };

  const fetchColleagues = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/employee-auth/colleagues`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await res.json();
      if (data.success) {
        setColleagues(data.data);
      }
    } catch (err) {
      console.error('Error fetching colleagues:', err);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error('Error accessing camera:', err);
    }
  };

  const getPosition = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject);
    });
  };

  const handleCheckIn = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      if (!videoRef.current || !canvasRef.current) throw new Error('Camera not initialized');
      
      const context = canvasRef.current.getContext('2d');
      if (!context) throw new Error('Canvas not supported');
      
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
      
      const blob = await new Promise<Blob | null>((resolve) => canvasRef.current?.toBlob(resolve, 'image/jpeg'));
      if (!blob) throw new Error('Failed to capture image');

      let currentLat = checkInLat;
      let currentLon = checkInLon;
      let addressStr = checkInAddress;

      if (currentLat === null || currentLon === null) {
        const pos = await getPosition();
        currentLat = pos.coords.latitude;
        currentLon = pos.coords.longitude;
        
        try {
          const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${currentLat}&lon=${currentLon}&format=json`, {
            headers: { 'Accept-Language': 'en-US,en;q=0.9' }
          });
          const geoData = await geoRes.json();
          if (geoData && geoData.display_name) {
            addressStr = geoData.display_name;
          }
        } catch (err) {
          console.warn('Reverse geocoding failed', err);
        }
      }
      
      const formData = new FormData();
      formData.append('photo', blob, 'checkin.jpg');
      formData.append('latitude', currentLat.toString());
      formData.append('longitude', currentLon.toString());
      if (addressStr) {
        formData.append('address', addressStr);
      }

      const token = localStorage.getItem('tracker_token');
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      
      const res = await fetch(`${backendUrl}/api/attendance/check-in`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setMessage('Check-in successful!');
        setIsError(false);
        if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
          setIsCameraOn(false);
        }
        if (token) fetchHistory(token);
      } else {
        setMessage(data.error || 'Check-in failed');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage(err.message || 'An error occurred during check-in');
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setLoading(true);
    setMessage('');
    
    try {
      const token = localStorage.getItem('tracker_token');
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      
      const res = await fetch(`${backendUrl}/api/attendance/check-out`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (data.success) {
        setMessage('Check-out successful!');
        setIsError(false);
        if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
          setIsCameraOn(false);
        }
        if (token) fetchHistory(token);
      } else {
        setMessage(data.error || 'Check-out failed');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage('An error occurred during check-out');
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleApplyLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (locationError) {
      setMessage(locationError);
      setIsError(true);
      return;
    }
    if (!lat || !lon) {
      setMessage('Acquiring location coordinates. Please try again in a moment.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    
    try {
      const token = localStorage.getItem('tracker_token');
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      
      const res = await fetch(`${backendUrl}/api/leaves`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          startDate: leaveStart,
          endDate: leaveEnd,
          type: leaveType,
          reason: leaveReason,
          emergencyContact,
          workHandoverEmployee,
          leaveDuration,
          session: leaveSession,
          latitude: lat,
          longitude: lon
        })
      });

      const data = await res.json();
      if (data.success) {
        setMessage('Leave applied successfully! Pending Admin approval.');
        setIsError(false);
        setLeaveStart(''); 
        setLeaveEnd(''); 
        setLeaveReason('');
        setEmergencyContact('');
        setWorkHandoverEmployee('');
        setLeaveDuration('Full Day');
        setLeaveSession('N/A');
        if (token) fetchLeaves(token);
      } else {
        setMessage(data.error || 'Failed to apply leave');
        setIsError(true);
      }
    } catch (err: any) {
      setMessage('An error occurred while applying for leave');
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchTasks = async (token: string) => {
    const backendUrl = getApiUrl().replace(/\/api$/, '');
    try {
      const res = await fetch(`${backendUrl}/api/tasks`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) setTasks(data.data);
    } catch (err) {
      console.error('Failed to fetch tasks', err);
    }
  };
  
  const updateTaskStatus = async (taskId: string, status: string) => {
    const token = localStorage.getItem('tracker_token');
    const backendUrl = getApiUrl().replace(/\/api$/, '');
    try {
      const res = await fetch(`${backendUrl}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) fetchTasks(token || '');
    } catch (err) {
      console.error('Failed to update task', err);
    }
  };

  const loadChat = async (emp: any) => {
    setActiveChat(emp);
    const token = localStorage.getItem('tracker_token');
    const backendUrl = getApiUrl().replace(/\/api$/, '');
    try {
      const res = await fetch(`${backendUrl}/api/messages/${emp._id}`, { headers: { 'Authorization': `Bearer ${token}` } });
      const data = await res.json();
      if (data.success) {
        setMessages(data.data);
        setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    } catch (err) {
      console.error('Failed to fetch messages', err);
    }
  };

  const handleLogoutClick = () => {
    setShowLogoutConfirm(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutConfirm(false);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('tracker_token');
    localStorage.removeItem('tracker_user');
    localStorage.removeItem('employeeToken');
    localStorage.removeItem('employee');
    sessionStorage.removeItem('mst_permissions_prompted');
    router.push('/login');
  };

  const handleCancelLogout = () => {
    setShowLogoutConfirm(false);
  };

  if (!user) return <div className="p-4 sm:p-8 text-white">Loading...</div>;

  return (
    <NotificationProvider userId={user._id || 'employee'} role="employee">
      <div className="min-h-screen p-1 sm:p-4 md:p-8 bg-black">
        <div className="max-w-7xl mx-auto space-y-4 md:space-y-8">
        
        <div className="flex flex-col sm:flex-row sm:justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-yellow-500">Welcome, {user.firstName}</h1>
            <p className="text-xs sm:text-sm md:text-base text-zinc-400">Manage your attendance, tasks, and daily reports.</p>
          </div>
          <div className="flex items-center gap-2 sm:gap-4 w-full sm:w-auto">
            <NotificationBell
              iconSize={20}
              iconClassName="text-zinc-400"
              className="bg-zinc-800/50 hover:bg-zinc-700"
            />
            <button 
              onClick={() => setActiveTab('Profile')} 
              className="flex-1 sm:flex-none bg-zinc-800 text-white px-3 sm:px-4 py-2 rounded-md font-semibold hover:bg-zinc-700 text-sm md:text-base"
            >
              Profile
            </button>
            <button onClick={handleLogoutClick} className="flex-1 sm:flex-none bg-zinc-800 text-white px-3 sm:px-4 py-2 rounded-md font-semibold hover:bg-zinc-700 text-sm md:text-base">Logout</button>
          </div>
        </div>

        <LogoutConfirmModal 
          isOpen={showLogoutConfirm}
          onConfirm={handleConfirmLogout}
          onCancel={handleCancelLogout}
          userName={user.firstName}
        />

        <NotificationPanel />
        <NotificationPrompt userId={user._id || 'employee'} />


        <div className="flex space-x-2 border-b border-zinc-800 pb-2 mb-6 overflow-x-auto hide-scrollbar">
          {tabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-md font-medium text-sm whitespace-nowrap transition-colors ${activeTab === tab ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Profile' && user?.empId && (
          <div className="space-y-4">
            <div className="flex justify-end">
               <button 
                  onClick={() => router.push('/tracker/edit-profile')}
                  className="bg-yellow-500 text-black px-4 py-2 rounded-md font-bold hover:bg-yellow-400"
               >
                 Edit Profile
               </button>
            </div>
            <div className="bg-zinc-900 rounded-3xl overflow-hidden border border-white/10">
               <EmployeeProfileView empId={user.empId} />
            </div>
          </div>
        )}

        {activeTab === 'Overview' && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Attendance Widget */}
              <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-2 sm:p-4 md:p-6 flex flex-col items-center">
                <h2 className="text-base sm:text-lg md:text-xl font-semibold text-yellow-500 w-full text-left mb-4">Daily Check-In</h2>
                
                {(() => {
                  const todayRecord = history.find((record: any) => new Date(record.date).toDateString() === new Date().toDateString());
                  const isCheckedIn = todayRecord && todayRecord.checkInTime;
                  const isCheckedOut = todayRecord && todayRecord.checkOutTime;

                  if (isCheckedOut) {
                    return (
                      <div className="flex flex-col items-center justify-center w-full py-8 sm:py-12 text-center">
                        <div className="w-16 h-16 bg-green-500/20 text-green-500 rounded-full flex items-center justify-center mb-4">
                          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                        </div>
                        <h3 className="text-xl font-semibold text-white mb-2">Attendance Completed</h3>
                        <p className="text-zinc-400">You have successfully checked out for today. Have a great day!</p>
                      </div>
                    );
                  }

                  if (isCheckedIn) {
                    return (
                      <div className="w-full flex flex-col items-center">
                        <div className="bg-green-500/10 border border-green-500/20 text-green-500 p-4 rounded-lg mb-6 w-full text-center">
                          🟢 You are currently checked in.
                        </div>
                        <button onClick={() => setShowCheckoutConfirm(true)} disabled={loading} className="w-full bg-zinc-800 text-white py-3 rounded-md font-semibold hover:bg-zinc-700 disabled:opacity-50 border border-zinc-700 transition-colors">
                          {loading ? 'Processing...' : 'Check-Out Now'}
                        </button>
                      </div>
                    );
                  }

                  return (
                    <>
                      <div className="relative w-full aspect-video bg-black rounded-lg overflow-hidden mb-4 border border-zinc-800 flex items-center justify-center">
                        {!isCameraOn ? (
                          <button onClick={() => { setIsCameraOn(true); setTimeout(startCamera, 100); fetchLocationForCheckIn(); }} className="bg-zinc-800 text-white px-4 py-2 rounded font-medium border border-zinc-700 hover:bg-zinc-700">Turn On Camera</button>
                        ) : (
                          <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
                        )}
                        <canvas ref={canvasRef} className="hidden" />
                      </div>
                      {isCameraOn && (
                        <div className="w-full mb-4 text-xs">
                          {isFetchingLocation && (
                            <div className="text-zinc-400 animate-pulse flex items-center gap-1.5 py-1">
                              <span className="inline-block w-2 h-2 rounded-full bg-yellow-500 animate-ping"></span>
                              Fetching location coordinates...
                            </div>
                          )}
                          {checkInLocationFetched && (
                            <div className="text-emerald-500 font-semibold bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-lg">
                              ✓ Location fetched successfully
                              {checkInAddress && (
                                <div className="text-[10px] text-zinc-300 font-normal mt-1 leading-relaxed">
                                  {checkInAddress}
                                </div>
                              )}
                            </div>
                          )}
                          {checkInLocationError && (
                            <div className="text-rose-500 font-semibold bg-rose-500/10 border border-rose-500/20 p-2.5 rounded-lg">
                              ❌ {checkInLocationError}
                            </div>
                          )}
                        </div>
                      )}
                      <div className="flex gap-4 w-full">
                        <button onClick={handleCheckIn} disabled={loading || isFetchingLocation} className="flex-1 bg-yellow-500 text-black py-2 rounded-md font-semibold hover:bg-yellow-400 disabled:opacity-50">{loading ? 'Processing...' : 'Check-In'}</button>
                      </div>
                    </>
                  );
                })()}
              </div>
              {/* History Placeholder */}
              <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-2 sm:p-4 md:p-6 mt-4 md:mt-0">
                <h2 className="text-base sm:text-lg md:text-xl font-semibold text-yellow-500 mb-4">Recent Attendance</h2>
                <div className="space-y-3">
                  {history.map((record) => (
                    <div key={record._id} className="bg-zinc-800 p-3 rounded border border-zinc-700">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium text-white">{new Date(record.date).toLocaleDateString()}</span>
                        <span className={`text-xs px-2 py-0.5 rounded ${record.status === 'Present' ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}`}>{record.status}</span>
                      </div>
                      <div className="text-xs text-zinc-400 mt-2">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-zinc-950/50 p-2 rounded-md gap-1 sm:gap-0">
                          <span className="text-left">In: {new Date(record.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          {record.totalWorkingHours ? (
                            <span className="sm:flex-1 sm:text-center text-yellow-500 font-medium">Duration: {record.totalWorkingHours} Hrs</span>
                          ) : <span className="sm:flex-1 sm:text-center text-zinc-600 font-medium">Working...</span>}
                          {record.checkOutTime ? (
                            <span className="sm:flex-1 sm:text-right">Out: {new Date(record.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                          ) : <span className="sm:flex-1 sm:text-right text-zinc-600">--:--</span>}
                        </div>
                        {record.location && (record.location.address || record.location.latitude) && (
                          <div className="mt-1 bg-zinc-950/30 px-2 py-1.5 rounded-md flex items-start gap-2 min-w-0">
                            <span className="text-zinc-500 font-medium shrink-0">📍</span>
                            <span className="text-zinc-300 break-words min-w-0 overflow-hidden text-ellipsis line-clamp-2">
                              {record.location.address ? record.location.address : `${record.location.latitude}, ${record.location.longitude}`}
                            </span>
                          </div>
                        )}
                        {(record.employeeId?.shift?.name || user?.shift?.name) && (
                          <div className="mt-1.5 bg-zinc-950/30 px-2 py-1.5 rounded-md flex items-center gap-2 text-yellow-500 font-medium">
                            <span className="shrink-0">📅</span>
                            <span className="truncate">
                              Shift: {record.employeeId?.shift?.name || user?.shift?.name} ({record.employeeId?.shift?.startTime || user?.shift?.startTime} - {record.employeeId?.shift?.endTime || user?.shift?.endTime})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            {/* Attendance Calendar */}
            <AttendanceCalendar allAttendance={allAttendance} leaves={leaves} workStatuses={workStatuses} userShift={user?.shift} />
          </div>
        )}

        {activeTab === 'Work Updates' && (
          
        <div className="bg-zinc-950 p-2 sm:p-4 md:p-6 rounded-lg border border-zinc-800 shadow-xl">
          <WorkStatusView token={localStorage.getItem('tracker_token') || ''} backendUrl={getApiUrl().replace(/\/api$/, '')} />
        </div>
        )}

        {activeTab === 'Salary & Advances' && (
          
        <div className="bg-zinc-950 p-2 sm:p-4 md:p-6 rounded-lg border border-zinc-800 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6">Salary & Advance Payments</h2>
          <SalaryView token={localStorage.getItem('tracker_token') || ''} backendUrl={getApiUrl().replace(/\/api$/, '')} />
        </div>
        )}

        {activeTab === 'Overtime' && (
          
        <div className="bg-zinc-950 p-2 sm:p-4 md:p-6 rounded-lg border border-zinc-800 shadow-xl">
          <h2 className="text-2xl font-bold text-white mb-6">Overtime Logging</h2>
          <OvertimeView token={localStorage.getItem('tracker_token') || ''} backendUrl={getApiUrl().replace(/\/api$/, '')} />
        </div>
        )}

        {activeTab === 'Leaves' && (
          <div className="space-y-6">
            {/* Leaves Statistics Header */}
            {(() => {
              const approvedLeaves = leaves.filter(l => l.status === 'Approved');
              const pendingLeaves = leaves.filter(l => l.status === 'Pending');
              const rejectedLeaves = leaves.filter(l => l.status === 'Rejected');
              const cancelledLeaves = leaves.filter(l => l.status === 'Cancelled' || l.status === 'Withdrawn');
              
              const totalDaysApproved = approvedLeaves.reduce((acc, curr) => acc + (curr.totalDays || 0), 0);
              const remainingBalance = Math.max(0, 12 - totalDaysApproved);

              const currentMonth = new Date().getMonth();
              const currentYear = new Date().getFullYear();
              const monthLeaves = leaves.filter(l => new Date(l.startDate).getMonth() === currentMonth && new Date(l.startDate).getFullYear() === currentYear).length;
              const yearLeaves = leaves.filter(l => new Date(l.startDate).getFullYear() === currentYear).length;

              const statCards = [
                { title: 'Total Leaves', value: leaves.length, color: 'text-zinc-400' },
                { title: 'Approved Leaves', value: approvedLeaves.length, color: 'text-emerald-400' },
                { title: 'Pending Leaves', value: pendingLeaves.length, color: 'text-yellow-400' },
                { title: 'Rejected Leaves', value: rejectedLeaves.length, color: 'text-rose-400' },
                { title: 'Cancelled', value: cancelledLeaves.length, color: 'text-zinc-500' },
                { title: 'Total Days Taken', value: `${totalDaysApproved} Days`, color: 'text-zinc-200' },
                { title: 'Leave Balance', value: `${remainingBalance} Days`, color: 'text-blue-400' },
                { title: 'This Month Leaves', value: monthLeaves, color: 'text-zinc-300' },
                { title: 'This Year Leaves', value: yearLeaves, color: 'text-zinc-300' }
              ];

              return (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-3">
                  {statCards.map((card, i) => (
                    <div key={i} className="bg-zinc-900 border border-zinc-800 p-3.5 rounded-xl text-center flex flex-col justify-between shadow-md">
                      <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">{card.title}</span>
                      <span className={`text-base sm:text-lg font-black ${card.color}`}>{card.value}</span>
                    </div>
                  ))}
                </div>
              );
            })()}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Apply Leave widget */}
              <div className="lg:col-span-1 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6 shadow-xl h-fit">
                <h2 className="text-base sm:text-lg font-bold text-yellow-500 mb-4">Apply for Leave</h2>
                
                {locationError ? (
                  <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-3 rounded-lg text-xs font-semibold mb-4 leading-relaxed">
                    ⚠️ {locationError}
                  </div>
                ) : !lat || !lon ? (
                  <div className="bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 p-3 rounded-lg text-xs font-semibold mb-4 animate-pulse">
                    🛰️ Acquiring browser location coordinates...
                  </div>
                ) : (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-3 rounded-lg text-xs font-semibold mb-4">
                    🟢 Geolocation active. Coordinates verified.
                  </div>
                )}

                <form onSubmit={handleApplyLeave} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Start Date</label>
                      <input 
                        type="date" 
                        required 
                        value={leaveStart} 
                        onChange={(e) => setLeaveStart(e.target.value)} 
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">End Date</label>
                      <input 
                        type="date" 
                        required 
                        value={leaveEnd} 
                        onChange={(e) => setLeaveEnd(e.target.value)} 
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Leave Type</label>
                    <select 
                      value={leaveType} 
                      onChange={(e) => setLeaveType(e.target.value)} 
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500"
                    >
                      <option value="Casual">Casual Leave</option>
                      <option value="Sick">Sick Leave</option>
                      <option value="Emergency">Emergency Leave</option>
                      <option value="Paid">Paid Leave</option>
                      <option value="Unpaid">Unpaid Leave</option>
                      <option value="Maternity">Maternity Leave</option>
                      <option value="Paternity">Paternity Leave</option>
                      <option value="Comp Off">Comp Off</option>
                      <option value="Work From Home">Work From Home</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Duration</label>
                      <select 
                        value={leaveDuration} 
                        onChange={(e) => {
                          setLeaveDuration(e.target.value);
                          if (e.target.value === 'Full Day') setLeaveSession('N/A');
                        }} 
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500"
                      >
                        <option value="Full Day">Full Day</option>
                        <option value="Half Day">Half Day</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Session</label>
                      <select 
                        value={leaveSession} 
                        disabled={leaveDuration === 'Full Day'}
                        onChange={(e) => setLeaveSession(e.target.value)} 
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <option value="N/A">N/A</option>
                        <option value="Morning">Morning</option>
                        <option value="Afternoon">Afternoon</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Emergency Contact</label>
                      <input 
                        type="text" 
                        required 
                        value={emergencyContact} 
                        onChange={(e) => setEmergencyContact(e.target.value)} 
                        placeholder="e.g. +91 999..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Handover Colleague</label>
                      <input 
                        type="text" 
                        required 
                        value={workHandoverEmployee} 
                        onChange={(e) => setWorkHandoverEmployee(e.target.value)} 
                        placeholder="Name of handover person"
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500" 
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Reason</label>
                    <textarea 
                      required 
                      value={leaveReason} 
                      onChange={(e) => setLeaveReason(e.target.value)} 
                      placeholder="Please specify detailed reason..."
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white h-20 focus:outline-none focus:border-yellow-500"
                    ></textarea>
                  </div>

                  <button 
                    type="submit" 
                    disabled={loading || !!locationError || !lat || !lon} 
                    className="w-full bg-yellow-500 text-black py-2.5 rounded-lg font-bold hover:bg-yellow-400 transition-colors disabled:opacity-40 disabled:cursor-not-allowed text-sm"
                  >
                    {loading ? 'Submitting Leave...' : 'Apply Leave'}
                  </button>
                </form>
              </div>

              {/* Leave History List */}
              <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6 shadow-xl flex flex-col justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-yellow-500 mb-4">My Leave History</h2>
                  {leaves.length === 0 ? (
                    <div className="text-center py-12 text-zinc-500 italic text-sm">
                      No leave applications found.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-zinc-800">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-zinc-900 border-b border-zinc-800 text-zinc-400 font-bold uppercase tracking-wider text-[10px]">
                            <th className="p-3">Leave ID</th>
                            <th className="p-3">Category</th>
                            <th className="p-3">Duration</th>
                            <th className="p-3">Start Date</th>
                            <th className="p-3">End Date</th>
                            <th className="p-3">Days</th>
                            <th className="p-3">Location</th>
                            <th className="p-3 text-center">Status</th>
                            <th className="p-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {leaves.map((l: any) => {
                            let statusColor = 'bg-zinc-800 text-zinc-400';
                            if (l.status === 'Approved') statusColor = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
                            else if (l.status === 'Pending') statusColor = 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
                            else if (l.status === 'Rejected') statusColor = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
                            else if (l.status === 'Cancelled' || l.status === 'Withdrawn') statusColor = 'bg-zinc-800 text-zinc-500 border border-zinc-700/50';

                            return (
                              <tr key={l._id} className="border-b border-zinc-800 hover:bg-zinc-900/40 text-zinc-300">
                                <td className="p-3 font-semibold text-zinc-400">{l.leaveNumber || `LV-${l._id.slice(-5).toUpperCase()}`}</td>
                                <td className="p-3 font-semibold text-white">{l.leaveCategory || l.type}</td>
                                <td className="p-3">{l.leaveDuration || 'Full Day'}</td>
                                <td className="p-3">{new Date(l.startDate).toLocaleDateString()}</td>
                                <td className="p-3">{new Date(l.endDate).toLocaleDateString()}</td>
                                <td className="p-3 font-bold text-yellow-500">{l.totalDays || 1}</td>
                                <td className="p-3 truncate max-w-[120px]" title={l.requestedLocation || 'Unknown'}>
                                  {l.requestedLocation || 'Unknown Location'}
                                </td>
                                <td className="p-3 text-center">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor}`}>
                                    {l.status}
                                  </span>
                                </td>
                                <td className="p-3 text-center">
                                  <button
                                    onClick={() => {
                                      setSelectedLeave(l);
                                      setShowLeaveDetailsModal(true);
                                    }}
                                    type="button"
                                    className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500 hover:text-black transition px-2.5 py-1 rounded text-[10px] font-bold border border-yellow-500/20"
                                  >
                                    View Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Leave Details Modal */}
            {showLeaveDetailsModal && selectedLeave && (
              <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex justify-center items-start md:items-center p-4 overflow-y-auto">
                <div className="bg-zinc-950 w-full max-w-3xl rounded-2xl border border-zinc-800 shadow-2xl p-4 sm:p-6 relative mt-10 md:mt-0">
                  {/* Close button */}
                  <button 
                    onClick={() => {
                      setSelectedLeave(null);
                      setShowLeaveDetailsModal(false);
                    }} 
                    type="button"
                    className="absolute right-4 top-4 p-2 text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 rounded-lg hover:bg-zinc-800 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <h3 className="text-base sm:text-lg font-bold text-yellow-500 border-b border-zinc-855 pb-3 mb-4">
                    Leave Request Details ({selectedLeave.leaveNumber || 'N/A'})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left: Employee and Details info */}
                    <div className="space-y-4">
                      {/* Employee Info Header */}
                      <div className="flex items-center gap-3.5 bg-zinc-900/50 p-3 rounded-xl border border-zinc-850">
                        <img 
                          src={selectedLeave.employeeProfilePhoto || user?.profileImage || '/images/hero-character.png'} 
                          alt="Profile" 
                          className="w-12 h-12 rounded-full object-cover border border-yellow-500/40"
                        />
                        <div>
                          <h4 className="font-bold text-white text-sm">{selectedLeave.employeeName || `${user?.firstName} ${user?.lastName}`}</h4>
                          <p className="text-[10px] text-zinc-500 uppercase font-semibold">{selectedLeave.employeeDesignation || user?.position || 'Employee'}</p>
                          <p className="text-[10px] text-zinc-400">{selectedLeave.employeeEmail || user?.email}</p>
                        </div>
                      </div>

                      {/* Details Box */}
                      <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl p-4 space-y-2.5 text-xs text-zinc-300">
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Leave Type</span>
                          <span className="font-bold text-white">{selectedLeave.leaveCategory || selectedLeave.type}</span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Duration</span>
                          <span className="font-semibold text-zinc-200">
                            {selectedLeave.leaveDuration || 'Full Day'} {selectedLeave.session !== 'N/A' && `(${selectedLeave.session})`}
                          </span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Total Period</span>
                          <span className="text-zinc-200">
                            {new Date(selectedLeave.startDate).toLocaleDateString()} to {new Date(selectedLeave.endDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Total Days</span>
                          <span className="font-black text-yellow-500">{selectedLeave.totalDays || 1} Day(s)</span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Emergency Contact</span>
                          <span className="text-zinc-200">{selectedLeave.emergencyContact || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Handover Colleague</span>
                          <span className="text-zinc-200">{selectedLeave.workHandoverEmployee || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-zinc-855">
                          <span className="text-zinc-500">Requested Location</span>
                          <span className="text-emerald-400 font-semibold truncate max-w-[200px]" title={selectedLeave.requestedLocation}>
                            {selectedLeave.requestedLocation || 'Unknown'}
                          </span>
                        </div>
                        {selectedLeave.adminRemarks && (
                          <div className="pt-2">
                            <span className="text-zinc-500 block mb-1">Admin Remarks</span>
                            <p className="p-2 bg-zinc-900 rounded-lg text-[11px] italic text-zinc-400 border border-zinc-850">
                              "{selectedLeave.adminRemarks}"
                            </p>
                          </div>
                        )}
                        <div className="pt-2">
                          <span className="text-zinc-500 block mb-1">Reason</span>
                          <p className="p-2.5 bg-zinc-900 rounded-xl text-zinc-300 leading-relaxed max-h-24 overflow-y-auto">
                            {selectedLeave.reason}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Right: Approval workflow and timeline */}
                    <div className="flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-zinc-400 text-xs uppercase tracking-wider mb-4">Approval Process Timeline</h4>
                        <div className="relative pl-6 border-l border-zinc-800 space-y-5">
                          {selectedLeave.timeline && selectedLeave.timeline.length > 0 ? (
                            selectedLeave.timeline.map((step: any, sIdx: number) => (
                              <div key={sIdx} className="relative">
                                {/* Dot indicator */}
                                <span className="absolute -left-[30px] top-1.5 w-2 h-2 rounded-full bg-yellow-500 border border-zinc-950"></span>
                                <div className="text-[11px]">
                                  <div className="font-bold text-white flex justify-between items-center">
                                    <span>{step.title}</span>
                                    <span className="text-[9px] text-zinc-500 font-medium">{new Date(step.timestamp).toLocaleDateString()} {new Date(step.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                                  </div>
                                  <p className="text-[10px] text-zinc-400 mt-0.5">{step.action}</p>
                                  <span className="text-[9px] text-zinc-500 font-semibold block mt-0.5">By: {step.user}</span>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-[11px] text-zinc-500 italic">No timeline entries found.</div>
                          )}
                        </div>
                      </div>

                      {/* Cancel Leave Button (only shown for pending leaves) */}
                      {selectedLeave.status === 'Pending' && (
                        <div className="pt-4 mt-4 border-t border-zinc-850">
                          <button
                            type="button"
                            onClick={async () => {
                              const cancelReason = prompt('Please specify a reason for cancellation:');
                              if (cancelReason === null) return; // cancelled prompt
                              try {
                                const token = localStorage.getItem('tracker_token');
                                const backendUrl = getApiUrl().replace(/\/api$/, '');
                                const res = await fetch(`${backendUrl}/api/leaves/${selectedLeave._id}/cancel`, {
                                  method: 'PUT',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                  },
                                  body: JSON.stringify({ reason: cancelReason })
                                });
                                const cData = await res.json();
                                if (cData.success) {
                                  setMessage('Leave cancelled successfully');
                                  setIsError(false);
                                  setSelectedLeave(null);
                                  setShowLeaveDetailsModal(false);
                                  if (token) fetchLeaves(token);
                                } else {
                                  alert(cData.error || 'Failed to cancel leave');
                                }
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                            className="w-full bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500 hover:text-black transition text-rose-500 font-bold py-2 rounded-lg text-xs"
                          >
                            Withdraw / Cancel Request
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Tasks' && (
          
        <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-2 sm:p-4 md:p-6 ">
          <h2 className="text-lg font-semibold text-yellow-500 mb-4">My Assigned Tasks</h2>
          {tasks.length === 0 ? <p className="text-sm text-zinc-400">No tasks assigned.</p> : (
            <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
              {tasks.map(task => (
                <div key={task._id} className="bg-zinc-800 p-4 rounded border border-zinc-700">
                  <div className="flex justify-between items-start">
                    <h3 className="text-white font-medium">{task.title}</h3>
                    <select value={task.status} onChange={(e) => updateTaskStatus(task._id, e.target.value)} className={`text-xs px-2 py-1 rounded font-semibold ${task.status === 'Completed' ? 'bg-green-500/20 text-green-500' : 'bg-yellow-500/20 text-yellow-500'}`}>
                      <option value="Pending">Pending</option><option value="In Progress">In Progress</option><option value="Completed">Completed</option>
                    </select>
                  </div>
                  <p className="text-sm text-zinc-400 mt-2">{task.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        )}

        {activeTab === 'Messaging' && (() => {
          // ── inline chat handlers ─────────────────────────────────────────
          const backendUrl = getApiUrl().replace(/\/api$/, '');
          const token = localStorage.getItem('tracker_token') || '';

          const doLoadChat = async (emp: any) => {
            setActiveChat(emp);
            setChatSelectMode(false); setChatSelectedIds(new Set());
            try {
              const res = await fetch(`${backendUrl}/api/messages/${emp._id}`, { headers: { Authorization: `Bearer ${token}` } });
              const data = await res.json();
              if (data.success) { setMessages(data.data); chatScrollToBottom(); }
            } catch (e) { console.error(e); }
          };

          const doSend = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!activeChat || (!newMessage.trim() && chatFiles.length === 0)) return;
            setChatSending(true);
            const fd = new FormData();
            fd.append('recipientId', activeChat._id);
            if (newMessage.trim()) fd.append('content', newMessage.trim());
            chatFiles.forEach(f => fd.append('files', f));
            try {
              const res = await fetch(`${backendUrl}/api/messages`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
              const data = await res.json();
              if (data.success) { setNewMessage(''); setChatFiles([]); } // socket fires 'newMessage' to sender
            } catch (e) { console.error(e); } finally { setChatSending(false); }
          };

          const doEditSubmit = async () => {
            if (!chatEditingMsg || !chatEditContent.trim()) return;
            try {
              const res = await fetch(`${backendUrl}/api/messages/${chatEditingMsg._id}/edit`, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ content: chatEditContent.trim() }) });
              const data = await res.json();
              if (data.success) { setMessages((p: any[]) => p.map((m: any) => m._id === data.data._id ? data.data : m)); setChatEditingMsg(null); setChatEditContent(''); }
              else alert(data.error || 'Edit failed');
            } catch (e) { console.error(e); }
          };

          const doDelete = async (msg: any, forEveryone: boolean) => {
            try {
              const res = await fetch(`${backendUrl}/api/messages/${msg._id}/delete`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ deleteForEveryone: forEveryone }) });
              const data = await res.json();
              if (data.success) {
                if (forEveryone) setMessages((p: any[]) => p.map((m: any) => m._id === msg._id ? { ...m, isDeleted: true, content: '', fileUrls: [] } : m));
                else setMessages((p: any[]) => p.filter((m: any) => m._id !== msg._id));
              } else alert(data.error || 'Delete failed');
            } catch (e) { console.error(e); } finally { setChatDeleteTarget(null); }
          };

          const doReact = async (msgId: string, emoji: string) => {
            setChatReactionTarget(null);
            try {
              const res = await fetch(`${backendUrl}/api/messages/${msgId}/react`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ emoji }) });
              const data = await res.json();
              if (data.success) setMessages((p: any[]) => p.map((m: any) => m._id === data.data._id ? data.data : m));
            } catch (e) { console.error(e); }
          };

          const doBulkDelete = async () => {
            for (const id of chatSelectedIds) {
              const msg = messages.find((m: any) => m._id === id);
              if (msg) await doDelete(msg, false);
            }
            setChatSelectMode(false); setChatSelectedIds(new Set());
          };

          return (
          <div
            className="rounded-xl border border-white/10 bg-zinc-900/30 flex flex-col h-[600px] overflow-hidden relative"
            onClick={() => { setChatContextMenu(null); setChatReactionTarget(null); }}
          >
            {!activeChat ? (
              // ── Contact List ──────────────────────────────────────────────
              <>
                <div className="p-4 border-b border-zinc-800">
                  <h2 className="text-lg font-bold text-yellow-500">Team Messages</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">Select a colleague to chat</p>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                  {colleagues.map((emp: any) => (
                    <button key={emp._id} onClick={() => doLoadChat(emp)}
                      className="w-full text-left p-3 rounded-xl border border-transparent hover:bg-zinc-800/50 hover:border-yellow-500/30 flex items-center gap-3 transition-all">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-black text-sm font-bold flex-shrink-0">
                        {emp.firstName?.[0]}{emp.lastName?.[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">{emp.firstName} {emp.lastName}</div>
                        <div className="text-xs text-zinc-500 capitalize">{emp.role}</div>
                      </div>
                    </button>
                  ))}
                  {colleagues.length === 0 && <p className="text-center text-zinc-500 text-sm mt-6">No colleagues found.</p>}
                </div>
              </>
            ) : (
              // ── Chat View ─────────────────────────────────────────────────
              <>
                {/* Header */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-zinc-800 bg-zinc-900/90 flex-shrink-0">
                  <button onClick={() => setActiveChat(null)} className="text-zinc-400 hover:text-white"><ArrowLeft className="w-5 h-5" /></button>
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-yellow-500 to-orange-600 flex items-center justify-center text-black text-sm font-bold flex-shrink-0">
                    {activeChat.firstName?.[0]}{activeChat.lastName?.[0]}
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-white text-sm">{activeChat.firstName} {activeChat.lastName}</div>
                    <div className="text-xs text-green-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block animate-pulse" />Online</div>
                  </div>
                  {chatSelectMode ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-zinc-400">{chatSelectedIds.size} selected</span>
                      <button onClick={() => { const text = messages.filter((m: any) => chatSelectedIds.has(m._id)).map((m: any) => m.content).filter(Boolean).join('\n'); navigator.clipboard.writeText(text); setChatSelectMode(false); setChatSelectedIds(new Set()); }}
                        disabled={chatSelectedIds.size === 0} className="px-2.5 py-1 text-xs bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg disabled:opacity-40 flex items-center gap-1">
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <button onClick={doBulkDelete} disabled={chatSelectedIds.size === 0} className="px-2.5 py-1 text-xs bg-red-900/40 hover:bg-red-900/60 text-red-400 rounded-lg disabled:opacity-40 flex items-center gap-1">
                        <Trash2 className="w-3 h-3" /> Delete for Me
                      </button>
                      <button onClick={() => { setChatSelectMode(false); setChatSelectedIds(new Set()); }} className="p-1 text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
                    </div>
                  ) : (
                    <button onClick={() => setChatSelectMode(true)} className="text-xs text-zinc-400 hover:text-white px-3 py-1.5 rounded-lg bg-zinc-800/50 hover:bg-zinc-800">Select</button>
                  )}
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.02) 1px, transparent 0)', backgroundSize: '24px 24px' }}>
                  {messages.length === 0 && <p className="text-center text-zinc-500 text-sm mt-8">Say hi to {activeChat.firstName}! 👋</p>}
                  {messages.map((msg: any, idx: number) => {
                    const isMe = msg.sender?._id === user?._id;
                    const prevMsg = idx > 0 ? messages[idx - 1] : null;
                    const showSpace = prevMsg && (prevMsg as any).sender?._id !== msg.sender?._id;
                    const isSelected = chatSelectedIds.has(msg._id);
                    const canEdit = isMe && chatCanModify(msg.createdAt) && !msg.isDeleted && !!msg.content;
                    const canDelEveryone = isMe && chatCanModify(msg.createdAt) && !msg.isDeleted;
                    const groupedReactions: Record<string, number> = {};
                    (msg.reactions || []).forEach((r: any) => { groupedReactions[r.emoji] = (groupedReactions[r.emoji] || 0) + 1; });
                    return (
                      <div key={`${msg._id}-${idx}`} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} ${showSpace ? 'mt-5' : 'mt-1'} group relative`}>
                        {/* Reaction picker ABOVE bubble */}
                        {chatReactionTarget === msg._id && (
                          <div className={`flex items-center gap-1 bg-zinc-800 border border-zinc-700 rounded-2xl px-3 py-2 shadow-xl mb-1.5 z-20 ${isMe ? 'self-end' : 'self-start'}`} onClick={(e) => e.stopPropagation()}>
                            {CHAT_EMOJIS.map(emoji => (
                              <button key={emoji} onClick={(e) => { e.stopPropagation(); doReact(msg._id, emoji); }} className="text-lg hover:scale-125 transition-transform p-1 rounded-full hover:bg-zinc-700">{emoji}</button>
                            ))}
                          </div>
                        )}
                        {/* Reactions display ABOVE bubble */}
                        {Object.keys(groupedReactions).length > 0 && (
                          <div className={`flex gap-1 mb-1 flex-wrap ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {Object.entries(groupedReactions).map(([emoji, count]) => (
                              <button key={emoji} onClick={(e) => { e.stopPropagation(); doReact(msg._id, emoji); }}
                                className="flex items-center gap-0.5 bg-zinc-800 border border-zinc-700 rounded-full px-2 py-0.5 text-xs hover:bg-zinc-700">
                                <span>{emoji}</span>{count > 1 && <span className="text-zinc-400 text-[10px]">{count}</span>}
                              </button>
                            ))}
                          </div>
                        )}
                        {/* Bubble + hover buttons */}
                        <div className="flex items-end gap-1.5 max-w-[85%]">
                          {chatSelectMode && (
                            <div className={`flex-shrink-0 ${isMe ? 'order-last ml-1' : 'mr-1'}`}>
                              <button onClick={() => { const next = new Set(chatSelectedIds); next.has(msg._id) ? next.delete(msg._id) : next.add(msg._id); setChatSelectedIds(next); }}
                                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'bg-yellow-500 border-yellow-500' : 'border-zinc-600 hover:border-yellow-500'}`}>
                                {isSelected && <Check className="w-3 h-3 text-black" />}
                              </button>
                            </div>
                          )}
                          <div
                            className={`relative rounded-2xl px-4 py-2.5 text-sm shadow-md transition-all ${isMe ? 'bg-yellow-500 text-black rounded-tr-sm' : 'bg-zinc-800 text-white rounded-tl-sm border border-zinc-700'} ${isSelected ? 'ring-2 ring-yellow-400/60' : ''}`}
                            onClick={chatSelectMode ? () => { const next = new Set(chatSelectedIds); next.has(msg._id) ? next.delete(msg._id) : next.add(msg._id); setChatSelectedIds(next); } : undefined}
                            onContextMenu={(e) => { if (chatSelectMode) return; e.preventDefault(); e.stopPropagation(); setChatContextMenu({ msgId: msg._id, x: e.clientX, y: e.clientY }); setChatReactionTarget(null); }}
                          >
                            {msg.isDeleted ? (
                              <span className={`italic text-xs ${isMe ? 'text-black/50' : 'text-zinc-500'}`}>This message was deleted</span>
                            ) : (
                              <>
                                {msg.content && <p className="whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>}
                                {(msg.fileUrls || []).length > 0 && (
                                  <div className="mt-2 space-y-1.5">
                                    {(msg.fileUrls || []).filter(chatIsImage).length > 0 && (
                                      <div className={`grid gap-1 ${(msg.fileUrls || []).filter(chatIsImage).length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                        {(msg.fileUrls || []).filter(chatIsImage).map((url: string, i: number) => (
                                          <img key={i} src={url} alt="" className="rounded-lg cursor-pointer object-cover max-h-40 w-full border border-black/10 hover:opacity-90" onClick={() => window.open(url, '_blank')} />
                                        ))}
                                      </div>
                                    )}
                                    {(msg.fileUrls || []).filter((u: string) => !chatIsImage(u)).map((url: string, i: number) => (
                                      <a key={i} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 bg-black/15 px-3 py-2 rounded-lg text-xs font-medium hover:bg-black/25">
                                        {chatFileIcon(url)}<span className="truncate flex-1">{chatGetFileName(url)}</span><Download className="w-3 h-3 opacity-60" />
                                      </a>
                                    ))}
                                  </div>
                                )}
                                {msg.isEdited && <span className={`text-[9px] italic mt-0.5 block ${isMe ? 'text-black/50' : 'text-zinc-500'}`}>edited</span>}
                              </>
                            )}
                          </div>
                          {!chatSelectMode && !msg.isDeleted && (
                            <div className={`flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 ${isMe ? 'order-first' : 'order-last'}`}>
                              <button onClick={(e) => { e.stopPropagation(); setChatReactionTarget(chatReactionTarget === msg._id ? null : msg._id); setChatContextMenu(null); }}
                                className="p-1.5 rounded-full text-zinc-400 hover:text-yellow-400 hover:bg-zinc-700">
                                <SmilePlus className="w-4 h-4" />
                              </button>
                              <button onClick={(e) => { e.stopPropagation(); setChatContextMenu({ msgId: msg._id, x: e.clientX, y: e.clientY }); setChatReactionTarget(null); }}
                                className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-700">
                                <MoreVertical className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                        <span className="text-[9px] text-zinc-600 mt-0.5 px-1 select-none">
                          {chatFormatTime(msg.createdAt)}
                          {isMe && !msg.isDeleted && <CheckCheck className="w-2.5 h-2.5 inline ml-1 text-zinc-600" />}
                        </span>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                {!chatSelectMode && (
                  <div className="flex-shrink-0 bg-zinc-900 border-t border-zinc-800">
                    {/* File previews */}
                    {chatFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2 px-3 pt-2">
                        {chatFiles.map((f, i) => (
                          <div key={i} className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-1.5 text-xs max-w-[160px]">
                            {chatIsImage(f.name) ? <img src={URL.createObjectURL(f)} className="w-7 h-7 rounded object-cover" alt="" /> : chatFileIcon(f.name)}
                            <span className="truncate text-zinc-300">{f.name}</span>
                            <button onClick={() => setChatFiles(p => p.filter((_, idx) => idx !== i))} className="ml-1 text-zinc-500 hover:text-red-400"><X className="w-3 h-3" /></button>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Edit banner */}
                    {chatEditingMsg && (
                      <div className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 border-b border-yellow-500/20">
                        <Pencil className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                        <span className="text-xs text-yellow-400 flex-1 truncate">Editing: {chatEditingMsg.content}</span>
                        <button onClick={() => { setChatEditingMsg(null); setChatEditContent(''); setNewMessage(''); }} className="text-zinc-400 hover:text-white"><X className="w-4 h-4" /></button>
                      </div>
                    )}
                    <form onSubmit={chatEditingMsg ? (e) => { e.preventDefault(); doEditSubmit(); } : doSend} className="flex gap-2 items-end p-3">
                      <input ref={chatFileInputRef} type="file" id="empChatFiles" className="hidden" multiple
                        accept="image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx,.txt,.zip"
                        onChange={(e) => { if (e.target.files) setChatFiles(p => [...p, ...Array.from(e.target.files!)]); e.target.value = ''; }} />
                      <label htmlFor="empChatFiles"
                        className={`cursor-pointer w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 transition-colors ${chatFiles.length > 0 ? 'text-yellow-500 bg-yellow-500/10' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                        title="Attach files">
                        <Paperclip className="w-5 h-5" />
                      </label>
                      <div className="flex-1 bg-zinc-950 rounded-2xl border border-zinc-800 focus-within:border-yellow-500/50 overflow-hidden">
                        <textarea
                          ref={chatTextareaRef}
                          value={chatEditingMsg ? chatEditContent : newMessage}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.length > MAX_MSG_CHARS) return;
                            chatEditingMsg ? setChatEditContent(val) : setNewMessage(val);
                            e.target.style.height = 'auto';
                            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                          }}
                          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); chatEditingMsg ? doEditSubmit() : doSend(e as any); } }}
                          placeholder={chatEditingMsg ? 'Edit your message...' : 'Type a message... (Shift+Enter for new line)'}
                          className="w-full bg-transparent px-4 py-3 text-sm text-white focus:outline-none resize-none leading-relaxed min-h-[44px] max-h-[120px]"
                          disabled={chatSending} spellCheck rows={1}
                        />
                        {(chatEditingMsg ? chatEditContent : newMessage).length > 0 && (
                          <div className="flex justify-end px-3 pb-1.5">
                            <span className={`text-[9px] tabular-nums ${(chatEditingMsg ? chatEditContent : newMessage).length > MAX_MSG_CHARS * 0.9 ? 'text-red-400' : 'text-zinc-600'}`}>
                              {(chatEditingMsg ? chatEditContent : newMessage).length}/{MAX_MSG_CHARS}
                            </span>
                          </div>
                        )}
                      </div>
                      <button type="submit"
                        disabled={(!(chatEditingMsg ? chatEditContent : newMessage).trim() && chatFiles.length === 0) || chatSending}
                        className="bg-yellow-500 text-black w-10 h-10 rounded-full flex items-center justify-center font-bold hover:bg-yellow-400 disabled:opacity-40 flex-shrink-0">
                        {chatSending ? <Loader2 className="w-4 h-4 animate-spin" /> : chatEditingMsg ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4 ml-0.5" />}
                      </button>
                    </form>
                  </div>
                )}

                {/* Context Menu */}
                {chatContextMenu && (() => {
                  const msg = messages.find((m: any) => m._id === chatContextMenu.msgId);
                  if (!msg) return null;
                  const isMe = msg.sender?._id === user?._id;
                  const canEdit = isMe && chatCanModify(msg.createdAt) && !msg.isDeleted && !!msg.content;
                  const canDelEveryone = isMe && chatCanModify(msg.createdAt) && !msg.isDeleted;
                  return (
                    <div className="fixed z-50 bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl overflow-hidden min-w-[180px] py-1"
                      style={{ left: Math.min(chatContextMenu.x, window.innerWidth - 200), top: Math.min(chatContextMenu.y, window.innerHeight - 260) }}
                      onClick={(e) => e.stopPropagation()}>
                      {!msg.isDeleted && (
                        <div className="flex items-center justify-around px-2 py-1.5 border-b border-zinc-800">
                          {CHAT_EMOJIS.map(emoji => (
                            <button
                              key={emoji}
                              onClick={(e) => { e.stopPropagation(); doReact(msg._id, emoji); setChatContextMenu(null); }}
                              className="text-lg hover:scale-125 transition-transform p-1 rounded-full hover:bg-zinc-800"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      )}
                      {msg.content && !msg.isDeleted && (
                        <button onClick={() => { navigator.clipboard.writeText(msg.content); setChatContextMenu(null); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800">
                          <Copy className="w-4 h-4 text-zinc-500" /> Copy Text
                        </button>
                      )}
                      {canEdit && (
                        <button onClick={() => { setChatEditingMsg(msg); setChatEditContent(msg.content); setChatContextMenu(null); chatTextareaRef.current?.focus(); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800">
                          <Pencil className="w-4 h-4 text-yellow-500" /> Edit
                        </button>
                      )}
                      {(msg.fileUrls || []).map((url: string, i: number) => (
                        <a key={i} href={url} download target="_blank" rel="noreferrer" className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800">
                          <Download className="w-4 h-4 text-blue-400" /> Save File {(msg.fileUrls || []).length > 1 ? i + 1 : ''}
                        </a>
                      ))}
                      <div className="h-px bg-zinc-800 my-1" />
                      <button onClick={() => { doDelete(msg, false); setChatContextMenu(null); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-zinc-300 hover:bg-zinc-800">
                        <Trash2 className="w-4 h-4 text-zinc-500" /> Delete for Me
                      </button>
                      {canDelEveryone && (
                        <button onClick={() => { setChatDeleteTarget(msg); setChatContextMenu(null); }}
                          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-950/40">
                          <Trash2 className="w-4 h-4" /> Delete for Everyone
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* Delete confirmation modal */}
                {chatDeleteTarget && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setChatDeleteTarget(null)}>
                    <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
                      <h3 className="text-base font-bold text-white mb-2">Delete for Everyone?</h3>
                      <p className="text-sm text-zinc-400 mb-6">This message will be permanently deleted for all participants.</p>
                      <div className="flex gap-3">
                        <button onClick={() => setChatDeleteTarget(null)} className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-medium">Cancel</button>
                        <button onClick={() => doDelete(chatDeleteTarget, true)} className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-red-600 text-white hover:bg-red-500 font-bold">Delete</button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          );
        })()}

      </div>

      <CustomToast 
        message={message} 
        type={isError ? 'error' : 'success'} 
        onClose={() => setMessage('')} 
      />

      {showCheckoutConfirm && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] animate-in slide-in-from-top-4 fade-in duration-200">
          <div className="bg-zinc-900 border border-zinc-700 shadow-2xl rounded-xl p-4 flex flex-col sm:flex-row items-center gap-4 min-w-[320px]">
            <div className="flex items-center gap-3 flex-1">
              <div className="bg-yellow-500/10 p-2 rounded-full">
                <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
              </div>
              <p className="text-sm text-zinc-200 font-medium">
                {user ? `Hi ${user.firstName}, are you sure you want to check out?` : 'Are you sure you want to check out?'}
              </p>
            </div>
            <div className="flex items-center gap-2 mt-3 sm:mt-0 w-full sm:w-auto">
              <button 
                onClick={() => setShowCheckoutConfirm(false)}
                className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-md transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => {
                  setShowCheckoutConfirm(false);
                  handleCheckOut();
                }}
                className="flex-1 sm:flex-none px-3 py-1.5 text-xs font-semibold bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 rounded-md transition-colors border border-yellow-500/20"
              >
                Check Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </NotificationProvider>
  );  
}
