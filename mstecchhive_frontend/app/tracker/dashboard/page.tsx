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
import { NotificationPanel, NotificationBell } from '@/components/ui/NotificationPanel';
import { NotificationProvider, useNotifications } from '@/contexts/NotificationContext';
import { usePermissions } from '@/hooks/usePermissions';
import { getDetailedLocation, getHighAccuracyPosition } from '@/lib/utils/location';

import CustomToast from '@/components/ui/CustomToast';
import { Paperclip, Send, Loader2, ArrowLeft, SmilePlus, MoreVertical, Pencil, Trash2, Copy, Download, Check, CheckCheck, X, FileText, FileSpreadsheet, Image as ImageIcon, File, Clock, MapPin } from 'lucide-react';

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

function getCurrentCycleRange(details: any) {
  const now = new Date();
  if (details && details.salaryCycleStartDate && details.salaryCycleEndDate) {
    const sDate = new Date(details.salaryCycleStartDate);
    const eDate = new Date(details.salaryCycleEndDate);
    
    const startDay = sDate.getDate();
    const endDay = eDate.getDate();
    
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed
    
    // Cycle A: starts currentMonth - 1, ends currentMonth
    const startA = new Date(year, month - 1, startDay, 0, 0, 0, 0);
    const endA = new Date(year, month, endDay, 23, 59, 59, 999);
    
    // Cycle B: starts currentMonth, ends currentMonth + 1
    const startB = new Date(year, month, startDay, 0, 0, 0, 0);
    const endB = new Date(year, month + 1, endDay, 23, 59, 59, 999);
    
    if (now >= startA && now <= endA) {
      return { startDate: startA, endDate: endA };
    } else if (now >= startB && now <= endB) {
      return { startDate: startB, endDate: endB };
    } else {
      return { startDate: startB, endDate: endB };
    }
  }
  
  // Fallback to current calendar month
  const year = now.getFullYear();
  const month = now.getMonth();
  const startDate = new Date(year, month, 1, 0, 0, 0, 0);
  const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);
  return { startDate, endDate };
}

function getCycleStats(startDate: Date, endDate: Date, allAttendance: any[], leaves: any[], holidays: any[], workStatuses: any[]) {
  let totalDays = 0;
  let sundays = 0;
  let secondSaturdays = 0;
  let holidaysCount = 0;
  
  const start = new Date(startDate);
  start.setHours(0,0,0,0);
  const end = new Date(endDate);
  end.setHours(23,59,59,999);
  
  const current = new Date(start);
  while (current <= end) {
    totalDays++;
    const dayOfWeek = current.getDay(); // 0 = Sun, 6 = Sat
    const dom = current.getDate();
    
    if (dayOfWeek === 0) {
      if (sundays < 4) sundays++;
    } else if (dayOfWeek === 6) {
      if (dom > 7 && dom <= 14) {
        if (secondSaturdays < 1) secondSaturdays++;
      }
    } else {
      const dateStr = current.getFullYear() + '-' + String(current.getMonth() + 1).padStart(2, '0') + '-' + String(current.getDate()).padStart(2, '0');
      const isHoliday = holidays.some(h => {
        const hDate = new Date(h.date);
        const hStr = hDate.getFullYear() + '-' + String(hDate.getMonth() + 1).padStart(2, '0') + '-' + String(hDate.getDate()).padStart(2, '0');
        return hStr === dateStr;
      });
      if (isHoliday) holidaysCount++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  const workingDays = totalDays - sundays - secondSaturdays - holidaysCount;
  
  let presentDays = 0;
  let onTimeCount = 0;
  let lateCount = 0;
  let absentCount = 0;
  
  // Build work status map
  const workStatusMap: Record<string, number> = {};
  workStatuses.forEach(ws => {
    const wsDate = new Date(ws.date);
    const dateStr = wsDate.getFullYear() + '-' + String(wsDate.getMonth() + 1).padStart(2, '0') + '-' + String(wsDate.getDate()).padStart(2, '0');
    workStatusMap[dateStr] = ws.workProgressPercent || 0;
  });
  
  const cycleAttendance = allAttendance.filter(a => {
    const aDate = new Date(a.date);
    return aDate >= start && aDate <= end;
  });
  
  cycleAttendance.forEach(a => {
    if (a.status === 'Half-Day') {
      presentDays += 0.5;
      onTimeCount += 0.5;
    } else {
      presentDays += 1;
      if (a.status === 'Late') {
        lateCount += 1;
      } else {
        onTimeCount += 1;
      }
    }
  });
  
  const cycleLeaves = leaves.filter(l => {
    if (l.status !== 'Approved') return false;
    const lStart = new Date(l.startDate);
    const lEnd = new Date(l.endDate);
    return lStart <= end && lEnd >= start;
  });
  
  let totalLeavesTaken = 0;
  let paidLeaves = 0;
  let unpaidLeaves = 0;
  
  cycleLeaves.forEach(leave => {
    const lStart = new Date(Math.max(new Date(leave.startDate).getTime(), start.getTime()));
    const lEnd = new Date(Math.min(new Date(leave.endDate).getTime(), end.getTime()));
    
    const cur = new Date(lStart);
    while (cur <= lEnd) {
      const dayOfWeek = cur.getDay();
      const dom = cur.getDate();
      const isSunday = dayOfWeek === 0;
      const isSecondSat = dayOfWeek === 6 && dom > 7 && dom <= 14;
      const dateStr = cur.getFullYear() + '-' + String(cur.getMonth() + 1).padStart(2, '0') + '-' + String(cur.getDate()).padStart(2, '0');
      const isHoliday = holidays.some(h => {
        const hDate = new Date(h.date);
        const hStr = hDate.getFullYear() + '-' + String(hDate.getMonth() + 1).padStart(2, '0') + '-' + String(hDate.getDate()).padStart(2, '0');
        return hStr === dateStr;
      });
      
      if (!isSunday && !isSecondSat && !isHoliday) {
        if (totalLeavesTaken < 1) {
          paidLeaves++;
          totalLeavesTaken++;
        } else {
          unpaidLeaves++;
        }
      }
      cur.setDate(cur.getDate() + 1);
    }
  });
  
  absentCount = Math.max(0, workingDays - Math.floor(presentDays) - totalLeavesTaken);
  
  let totalWorkingHours = 0;
  let checkInSecondsSum = 0;
  let checkOutSecondsSum = 0;
  let checkInCount = 0;
  let checkOutCount = 0;
  
  cycleAttendance.forEach(a => {
    if (a.totalWorkingHours) {
      totalWorkingHours += a.totalWorkingHours;
    }
    if (a.checkInTime) {
      const t = new Date(a.checkInTime);
      checkInSecondsSum += t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds();
      checkInCount++;
    }
    if (a.checkOutTime) {
      const t = new Date(a.checkOutTime);
      checkOutSecondsSum += t.getHours() * 3600 + t.getMinutes() * 60 + t.getSeconds();
      checkOutCount++;
    }
  });
  
  const avgHoursVal = checkInCount > 0 ? (totalWorkingHours / checkInCount) : 0;
  const avgHoursHours = Math.floor(avgHoursVal);
  const avgHoursMins = Math.round((avgHoursVal - avgHoursHours) * 60);
  
  const formatAvgTime = (totalSeconds: number, count: number) => {
    if (count === 0) return '--:--';
    const avgSecs = totalSeconds / count;
    const hrs = Math.floor(avgSecs / 3600);
    const mins = Math.floor((avgSecs % 3600) / 60);
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const dispHrs = hrs % 12 || 12;
    return `${String(dispHrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${ampm}`;
  };
  
  const avgCheckInStr = formatAvgTime(checkInSecondsSum, checkInCount);
  const avgCheckOutStr = formatAvgTime(checkOutSecondsSum, checkOutCount);
  const onTimePercent = checkInCount > 0 ? Math.round((onTimeCount / checkInCount) * 100) : 0;
  
  return {
    workingDays,
    presentDays,
    onTimeCount,
    lateCount,
    absentCount,
    paidLeaves,
    unpaidLeaves,
    avgHoursStr: `${avgHoursHours}h ${avgHoursMins}m`,
    avgCheckInStr,
    avgCheckOutStr,
    onTimePercent
  };
}

// ─── Attendance Calendar Component ─────────────────────────────────────────────
interface AttendanceCalendarProps {
  allAttendance: any[];
  leaves: any[];
  workStatuses: any[];
  userShift?: any;
  holidays?: any[];
  companyDetails?: any;
  baseSalary?: number;
}

function AttendanceCalendar({ allAttendance, leaves, workStatuses, userShift, holidays = [], companyDetails, baseSalary = 0 }: AttendanceCalendarProps) {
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

    // Find holiday
    const holiday = holidays.find(h => {
      const hDate = new Date(h.date);
      return hDate.getFullYear() === date.getFullYear() &&
             hDate.getMonth() === date.getMonth() &&
             hDate.getDate() === date.getDate();
    });

    return {
      date,
      dateStr: localDateStr,
      attendance: att,
      leave,
      workStatus: ws,
      isWeekend,
      holiday,
    };
  };

  // Helper: convert any date to a local YYYY-MM-DD string (timezone-safe)
  const toLocalDateStr = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Calculate accrued salary up to a given date
  const calcAccruedSalary = (upToDate: Date): string => {
    if (!baseSalary) return '-';

    let start: Date;
    let end: Date;
    if (companyDetails?.salaryCycleStartDate && companyDetails?.salaryCycleEndDate) {
      start = new Date(companyDetails.salaryCycleStartDate);
      end = new Date(companyDetails.salaryCycleEndDate);
      // normalize to local midnight
      start = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      end = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    } else {
      start = new Date(upToDate.getFullYear(), upToDate.getMonth(), 1);
      end = new Date(upToDate.getFullYear(), upToDate.getMonth() + 1, 0);
    }

    const startStr = toLocalDateStr(start);
    const endStr = toLocalDateStr(end);
    const upToStr = toLocalDateStr(upToDate);

    // Calculate total working days in cycle (exclude Sundays and 2nd Saturdays)
    let weekOffCount = 0;
    const monthSatCount: Record<string, number> = {};
    const tmp = new Date(start);
    while (toLocalDateStr(tmp) <= endStr) {
      const day = tmp.getDay();
      const mk = `${tmp.getFullYear()}-${tmp.getMonth()}`;
      if (day === 0) {
        weekOffCount++;
      } else if (day === 6) {
        monthSatCount[mk] = (monthSatCount[mk] || 0) + 1;
        if (monthSatCount[mk] === 2) weekOffCount++;
      }
      tmp.setDate(tmp.getDate() + 1);
    }
    const periodDays = Math.round((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
    const workingDays = Math.max(1, periodDays - weekOffCount);

    // Count present attendance days from cycle start up to selected day (timezone-safe string compare)
    const presentCount = allAttendance.filter(a => {
      const aDate = new Date(a.date);
      const aStr = toLocalDateStr(aDate);
      return aStr >= startStr && aStr <= upToStr;
    }).length;

    // Count approved paid leaves within cycle up to selected day
    // (cancelled/rejected leaves do NOT count — those are treated as absent/working days)
    const paidLeaveCount = leaves.filter(l => {
      if (l.status !== 'Approved') return false;
      const lStart = new Date(l.startDate);
      const lEnd = new Date(l.endDate);
      const lStartStr = toLocalDateStr(lStart);
      const lEndStr = toLocalDateStr(lEnd);
      // At least part of the leave falls within [cycleStart, upToDate]
      return lStartStr <= upToStr && lEndStr >= startStr;
    }).length; // counts 1 per approved leave record (1 per leave request)

    const earnedDays = presentCount + paidLeaveCount;
    const accrued = Math.round((baseSalary / workingDays) * earnedDays);
    const perDay = Math.round(baseSalary / workingDays);
    const breakdown = paidLeaveCount > 0
      ? `${presentCount} present + ${paidLeaveCount} paid leave`
      : `${presentCount} days`;
    return `\u20b9${accrued.toLocaleString('en-IN')} (${breakdown} \u00d7 \u20b9${perDay.toLocaleString('en-IN')}/day)`;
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
              const isSelected = selectedDay && selectedDay.date.toDateString() === cell.toDateString();

              // Determine styling
              let cellClass = "bg-zinc-900/40 border border-zinc-800/60 text-zinc-400";
              let statusText = "";
              let dotColor = "";

              if (isFuture) {
                cellClass = "bg-zinc-900/10 border border-zinc-900/20 text-zinc-700 cursor-not-allowed";
              } else if (details.holiday) {
                // Festival/holiday declared by admin
                cellClass = "bg-amber-950/30 border border-amber-500/40 text-amber-400 hover:bg-amber-900/30";
                statusText = details.holiday.name;
                dotColor = "bg-amber-500";
              } else if (details.attendance) {
                cellClass = "bg-emerald-950/30 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-900/30";
                statusText = details.attendance.checkOutTime ? "Present" : "Checked-in";
                dotColor = details.leave ? "bg-emerald-400 animate-pulse" : "bg-emerald-500";
              } else if (details.leave) {
                // Leave recorded (and no attendance)
                const isApproved = details.leave.status === 'Approved';
                cellClass = isApproved 
                  ? "bg-indigo-950/30 border border-indigo-500/30 text-indigo-400 hover:bg-indigo-900/30"
                  : "bg-indigo-950/10 border border-indigo-500/20 border-dashed text-indigo-400/80 hover:bg-indigo-900/20";
                statusText = details.leave.status === 'Approved' ? 'On Leave' : 'Leave Pending';
                dotColor = "bg-indigo-500";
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
                  className={`relative aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${cellClass} ${isSelected ? 'ring-2 ring-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]' : isToday ? 'ring-1 ring-zinc-500' : ''}`}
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

              {selectedDay.leave && (
                <div className="space-y-3 mb-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-zinc-500">Leave Status</span>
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
              )}

              {selectedDay.attendance ? (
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

                  {selectedDay.attendance?.location && (selectedDay.attendance.location.address || (selectedDay.attendance.location.latitude && selectedDay.attendance.location.longitude)) && (
                    <div className="border-t border-zinc-800/60 pt-3">
                      <span className="text-xs text-zinc-500 flex items-center gap-1.5 mb-1.5">
                        <MapPin size={12} className="text-rose-500" /> Location
                      </span>
                      <p className="text-xs text-zinc-300 bg-zinc-950/40 p-2.5 rounded-xl border border-zinc-850 leading-relaxed max-h-24 overflow-y-auto">
                        {selectedDay.attendance.location.address || `Lat: ${selectedDay.attendance.location.latitude}, Lon: ${selectedDay.attendance.location.longitude}`}
                      </p>
                    </div>
                  )}

                  {/* Accrued Salary */}
                  {baseSalary > 0 && (
                    <div className="flex justify-between items-center border-t border-zinc-800/60 pt-3">
                      <span className="text-xs text-zinc-500">Salary Accrued (Up to This Day)</span>
                      <span className="text-xs font-bold text-emerald-400">{calcAccruedSalary(new Date(selectedDay.date))}</span>
                    </div>
                  )}

                  {selectedDay.workStatus?.eveningReport && (
                    <div>
                      <span className="text-xs text-zinc-500 block mb-1">Evening Report</span>
                      <p className="text-xs text-zinc-300 bg-zinc-950/40 p-2 rounded-md border border-zinc-850 max-h-24 overflow-y-auto">
                        {selectedDay.workStatus.eveningReport}
                      </p>
                    </div>
                  )}
                </div>
              ) : !selectedDay.leave && !selectedDay.isWeekend && !selectedDay.holiday ? (
                <div className="text-center py-6">
                  <span className="text-2xl block mb-2">⚠️</span>
                  <h4 className="font-bold text-rose-400">Absent</h4>
                  <p className="text-xs text-zinc-500 mt-1">No check-in or leave recorded for this working day.</p>
                </div>
              ) : !selectedDay.leave && !selectedDay.attendance && selectedDay.holiday ? (
                <div className="text-center py-6">
                  <span className="text-2xl block mb-2">🎉</span>
                  <h4 className="font-bold text-amber-400">{selectedDay.holiday.name}</h4>
                  <p className="text-xs text-zinc-500 mt-1">Company declared festival holiday.</p>
                </div>
              ) : !selectedDay.leave && selectedDay.isWeekend ? (
                <div className="text-center py-6">
                  <span className="text-2xl block mb-2">🏡</span>
                  <h4 className="font-bold text-zinc-400">Weekend</h4>
                  <p className="text-xs text-zinc-500 mt-1">Regular weekly off-day.</p>
                </div>
              ) : null}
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
                <span>Present / Checked-in</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-indigo-500/20 border border-indigo-500/30"></span>
                <span>Leave</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-md bg-amber-500/20 border border-amber-500/40"></span>
                <span>Holiday</span>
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
  const todayObj = new Date();
  const localTodayStr = `${todayObj.getFullYear()}-${String(todayObj.getMonth() + 1).padStart(2, '0')}-${String(todayObj.getDate()).padStart(2, '0')}`;
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const [allAttendance, setAllAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [workStatuses, setWorkStatuses] = useState<any[]>([]);
  const [activeTab, _setActiveTab] = useState('Overview');
  const [companyDetails, setCompanyDetails] = useState<any>(null);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam) {
      _setActiveTab(decodeURIComponent(tabParam));
    } else {
      const saved = localStorage.getItem('employeeTrackerTab');
      if (saved) _setActiveTab(saved);
    }
  }, []);

  const setActiveTab = (tab: string) => {
    _setActiveTab(tab);
    localStorage.setItem('employeeTrackerTab', tab);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);
  };
  const tabs = ['Overview', 'Work Updates', 'Salary & Advances', 'Leaves', 'Tasks'];
  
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
  const [address, setAddress] = useState<string>('');
  const [locationError, setLocationError] = useState<string>('');

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showCheckoutConfirm, setShowCheckoutConfirm] = useState(false);


  // Socket & Chat/Task State
  const [socket, setSocket] = useState<Socket | null>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [taskFilterDate, setTaskFilterDate] = useState('');
  const [taskPage, setTaskPage] = useState(1);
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
      const locationDetails = await getDetailedLocation();
      setCheckInLat(locationDetails.latitude);
      setCheckInLon(locationDetails.longitude);
      setCheckInAddress(locationDetails.formattedAddress);
      setCheckInLocationFetched(true);
      console.log('[Dashboard] Check-in location details:', locationDetails);
    } catch (err: any) {
      console.warn('Error fetching location: ', err);
      setCheckInLocationError('Location permissions are required to check in. Please enable location access in your browser settings.');
    } finally {
      setIsFetchingLocation(false);
    }
  };

  useEffect(() => {
    const userData = localStorage.getItem('tracker_user');
    const token = localStorage.getItem('tracker_token');
    
    if (!token || !userData) {
      localStorage.removeItem('tracker_token');
      localStorage.removeItem('tracker_user');
      localStorage.removeItem('employeeToken');
      localStorage.removeItem('employee');
      router.push('/login');
      return;
    }
    const parsedUser = JSON.parse(userData);
    setUser(parsedUser);

    // Fetch fresh profile from backend to ensure data is updated
    const fetchFreshProfile = async () => {
      try {
        const backendUrl = getApiUrl().replace(/\/api$/, '');
        const res = await fetch(`${backendUrl}/api/employee-auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const resData = await res.json();
        if (resData.success && resData.data) {
          setUser(resData.data);
          localStorage.setItem('tracker_user', JSON.stringify(resData.data));
        }
      } catch (err) {
        console.error('Failed to refresh profile in dashboard:', err);
      }
    };
    fetchFreshProfile();

    fetchHistory(token);
    fetchTasks(token);
    fetchColleagues(token);
    fetchLeaves(token);
    fetchWorkStatuses(token);
    fetchCompanyDetails(token);
    fetchHolidays(token);

    const updateClock = () => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 1000);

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
      clearInterval(clockTimer);
    };
  }, [router]);

  useEffect(() => {
    if (activeTab === 'Leaves') {
      getDetailedLocation()
        .then((details) => {
          setLat(details.latitude);
          setLon(details.longitude);
          setAddress(details.formattedAddress);
          setLocationError('');
          console.log(`[Dashboard/Leaves] Detailed location acquired:`, details);
        })
        .catch((error) => {
          console.warn('Error fetching location: ', error);
          setLocationError('Location permission is required to apply for leave. Please enable location access in your browser settings.');
        });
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

  const fetchCompanyDetails = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/settings/company-details`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setCompanyDetails(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch company details', err);
    }
  };

  const fetchHolidays = async (token: string) => {
    try {
      const backendUrl = getApiUrl().replace(/\/api$/, '');
      const res = await fetch(`${backendUrl}/api/holidays`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setHolidays(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch holidays', err);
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
    return getHighAccuracyPosition();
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
        const locationDetails = await getDetailedLocation();
        currentLat = locationDetails.latitude;
        currentLon = locationDetails.longitude;
        addressStr = locationDetails.formattedAddress;
        console.log('[Dashboard] Fallback check-in location:', locationDetails);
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

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(leaveStart);
    start.setHours(0, 0, 0, 0);
    const end = new Date(leaveEnd);
    end.setHours(0, 0, 0, 0);

    if (start < today) {
      setMessage('Start date cannot be in the past.');
      setIsError(true);
      return;
    }

    if (end < start) {
      setMessage('End date must be greater than or equal to start date.');
      setIsError(true);
      return;
    }

    if (emergencyContact) {
      const cleanedPhone = emergencyContact.replace(/[-()\s+]/g, '');
      if (cleanedPhone.length < 7 || cleanedPhone.length > 15 || !/^\d+$/.test(cleanedPhone)) {
        setMessage('Please enter a valid emergency contact phone number (7-15 digits).');
        setIsError(true);
        return;
      }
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
          longitude: lon,
          requestedLocation: address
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
        
        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white flex items-center gap-2">
              {(() => {
                const hr = new Date().getHours();
                let greet = 'Good morning';
                if (hr >= 12 && hr < 17) greet = 'Good afternoon';
                else if (hr >= 17) greet = 'Good evening';
                return `${greet}, ${user.firstName}!`;
              })()}
              <span className="inline-block animate-bounce text-2xl">👋</span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-zinc-400 mt-1">Here&apos;s what&apos;s happening with your attendance today.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4 w-full md:w-auto">
            {currentTime && (
              <div className="flex items-center gap-2.5 px-3 py-1.5 bg-zinc-900 border border-zinc-805 rounded-xl">
                <Clock className="w-4 h-4 text-yellow-500" />
                <div className="text-left">
                  <span className="text-[9px] text-zinc-500 block uppercase font-bold tracking-wider leading-none mb-0.5">Current Time</span>
                  <span className="text-xs font-bold text-white leading-none">{currentTime}</span>
                </div>
              </div>
            )}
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
          <div className="space-y-6 text-white">
            {(() => {
              const cycleRange = getCurrentCycleRange(companyDetails);
              const stats = getCycleStats(cycleRange.startDate, cycleRange.endDate, allAttendance, leaves, holidays, workStatuses);
              
              const formatDateStr = (d: Date) => {
                return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              };
              
              const cycleStartDay = cycleRange.startDate.getDate();
              const suffix = (day: number) => {
                if (day > 3 && day < 21) return 'th';
                switch (day % 10) {
                  case 1:  return "st";
                  case 2:  return "nd";
                  case 3:  return "rd";
                  default: return "th";
                }
              };
              const cycleDayStr = `${cycleStartDay}${suffix(cycleStartDay)}`;

              const todayRecord = history.find((record: any) => new Date(record.date).toDateString() === new Date().toDateString());
              const isCheckedIn = !!(todayRecord && todayRecord.checkInTime);
              const isCheckedOut = !!(todayRecord && todayRecord.checkOutTime);
              
              let todayStatus = 'Absent';
              let todayStatusColor = 'bg-red-500/20 text-red-400 border border-red-500/30';
              if (isCheckedOut) {
                todayStatus = 'Checked Out';
                todayStatusColor = 'bg-zinc-800 text-zinc-400 border border-zinc-700';
              } else if (isCheckedIn) {
                todayStatus = todayRecord.status === 'Late' ? 'Late' : 'Present';
                todayStatusColor = todayRecord.status === 'Late' 
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' 
                  : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
              }

              return (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                  
                  {/* Column 1: Today */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 flex flex-col items-center min-h-[400px] justify-between shadow-xl">
                    <div className="w-full flex justify-between items-center mb-4">
                      <h3 className="text-base font-bold text-white">Today</h3>
                      <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${todayStatusColor}`}>
                        {todayStatus}
                      </span>
                    </div>

                    {isCameraOn ? (
                      <div className="w-full flex flex-col items-center">
                        <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden mb-4 border border-zinc-800 flex items-center justify-center">
                          <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 w-full h-full object-cover" />
                          <canvas ref={canvasRef} className="hidden" />
                        </div>
                        {isFetchingLocation && (
                          <div className="w-full mb-2 px-1">
                            <div className="relative bg-zinc-900/80 border border-zinc-700/50 rounded-xl p-3 overflow-hidden">
                              {/* Animated gradient background sweep */}
                              <div className="absolute inset-0 opacity-20" style={{
                                background: 'linear-gradient(90deg, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444, #f59e0b)',
                                backgroundSize: '300% 100%',
                                animation: 'locationGradientSweep 2s linear infinite'
                              }} />
                              
                              <div className="relative flex items-center gap-3">
                                {/* Spinning satellite icon */}
                                <div className="relative flex-shrink-0">
                                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-yellow-500 via-emerald-500 to-blue-500 flex items-center justify-center" style={{ animation: 'locationPulseRing 1.5s ease-in-out infinite' }}>
                                    <MapPin className="w-4 h-4 text-white" style={{ animation: 'locationBounce 1s ease-in-out infinite' }} />
                                  </div>
                                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-yellow-400" style={{ animation: 'locationPing 1.2s ease-in-out infinite' }} />
                                </div>

                                <div className="flex-1 min-w-0">
                                  <p className="text-[11px] font-semibold text-white mb-1.5">Acquiring GPS Location...</p>
                                  {/* Animated multi-color progress bar */}
                                  <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{
                                      background: 'linear-gradient(90deg, #f59e0b, #10b981, #3b82f6, #8b5cf6)',
                                      backgroundSize: '200% 100%',
                                      animation: 'locationProgressBar 1.5s ease-in-out infinite, locationGradientSweep 2s linear infinite',
                                      width: '60%'
                                    }} />
                                  </div>
                                  <p className="text-[9px] text-zinc-500 mt-1">Waiting for high-accuracy fix...</p>
                                </div>
                              </div>
                            </div>

                            {/* Inline keyframes via style tag */}
                            <style>{`
                              @keyframes locationGradientSweep {
                                0% { background-position: 0% 50%; }
                                100% { background-position: 300% 50%; }
                              }
                              @keyframes locationProgressBar {
                                0% { width: 15%; }
                                50% { width: 75%; }
                                100% { width: 15%; }
                              }
                              @keyframes locationPulseRing {
                                0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(234,179,8,0.4); }
                                50% { transform: scale(1.08); box-shadow: 0 0 0 8px rgba(234,179,8,0); }
                              }
                              @keyframes locationBounce {
                                0%, 100% { transform: translateY(0); }
                                50% { transform: translateY(-2px); }
                              }
                              @keyframes locationPing {
                                0%, 100% { transform: scale(1); opacity: 1; }
                                50% { transform: scale(1.8); opacity: 0; }
                              }
                            `}</style>
                          </div>
                        )}
                        {checkInLocationFetched && (
                          <div className="text-[11px] text-emerald-500 font-semibold bg-emerald-500/10 border border-emerald-500/20 p-2 rounded-lg w-full text-center mb-2">
                            ✓ Location fetched successfully
                            {checkInAddress && <span className="block text-[9px] text-zinc-300 font-normal mt-0.5 truncate">{checkInAddress}</span>}
                          </div>
                        )}
                        {checkInLocationError && (
                          <div className="text-[11px] text-rose-500 font-semibold bg-rose-500/10 border border-rose-500/20 p-2 rounded-lg w-full text-center mb-2">
                            ❌ {checkInLocationError}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="relative w-36 h-36 flex items-center justify-center my-4">
                        <svg viewBox="0 0 144 144" className="w-full h-full transform -rotate-90">
                          <circle cx="72" cy="72" r="60" className="stroke-zinc-800" strokeWidth="6" fill="transparent" />
                          <circle cx="72" cy="72" r="60" 
                            className={`transition-all duration-500 ${isCheckedIn ? 'stroke-emerald-500' : 'stroke-red-500'}`} 
                            strokeWidth="6" 
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 60}
                            strokeDashoffset={2 * Math.PI * 60 * (1 - (isCheckedIn ? 1.0 : 0.0))}
                          />
                        </svg>
                        <div className="absolute flex flex-col items-center justify-center text-center">
                          <span className="text-xl font-black text-white">{isCheckedIn ? '100%' : '0%'}</span>
                          <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider">Status</span>
                        </div>
                      </div>
                    )}

                    <div className="text-center px-4 my-2">
                      <p className="text-xs text-zinc-300 font-medium">
                        {isCheckedOut 
                          ? 'You have marked yourself as checked out today!' 
                          : isCheckedIn 
                            ? `You have marked yourself as present today!${todayRecord?.status === 'Late' ? ' You were late today.' : ''}`
                            : 'You have not marked your attendance today.'}
                      </p>
                    </div>

                    <div className="flex gap-3 w-full mt-4">
                      {isCheckedIn ? (
                        <button disabled className="flex-1 px-4 py-2.5 bg-zinc-900 border border-zinc-800 text-zinc-500 rounded-xl text-xs font-semibold">
                          Checked In
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            if (!isCameraOn) {
                              setIsCameraOn(true);
                              setTimeout(startCamera, 100);
                              fetchLocationForCheckIn();
                            } else {
                              handleCheckIn();
                            }
                          }}
                          disabled={loading}
                          className="flex-1 px-4 py-2.5 bg-yellow-500 text-black hover:bg-yellow-400 rounded-xl text-xs font-bold transition-all shadow-lg shadow-yellow-500/10"
                        >
                          {loading ? '...' : isCameraOn ? 'Confirm Check-In' : 'Check In'}
                        </button>
                      )}
                      
                      {isCheckedOut ? (
                        <button disabled className="flex-1 px-4 py-2.5 bg-zinc-900 border border-zinc-800 text-zinc-500 rounded-xl text-xs font-semibold">
                          Checked Out
                        </button>
                      ) : (
                        <button 
                          onClick={() => {
                            if (isCameraOn) {
                              if (videoRef.current && videoRef.current.srcObject) {
                                const stream = videoRef.current.srcObject as MediaStream;
                                stream.getTracks().forEach(track => track.stop());
                              }
                              setIsCameraOn(false);
                            } else {
                              setShowCheckoutConfirm(true);
                            }
                          }}
                          disabled={loading || (!isCheckedIn && !isCameraOn)}
                          className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                            isCameraOn 
                              ? 'border-zinc-700 text-zinc-400 bg-transparent hover:bg-zinc-905' 
                              : isCheckedIn 
                                ? 'border-rose-500 text-rose-500 bg-transparent hover:bg-rose-950/20' 
                                : 'border-zinc-800 text-zinc-600 bg-zinc-900/10 cursor-not-allowed'
                          }`}
                        >
                          {isCameraOn ? 'Cancel' : 'Check Out'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Column 2: Days Attended & Quick Stats */}
                  <div className="space-y-6">
                    
                    {/* Days Attended Card */}
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl relative overflow-hidden">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Days Attended</span>
                          <h4 className="text-xl font-black text-white mt-1">
                            {stats.presentDays} <span className="text-zinc-500 text-sm font-normal">/ {stats.workingDays} Working Days</span>
                          </h4>
                        </div>
                        <div className="text-right">
                          <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Current Cycle</span>
                          <span className="text-xs font-bold text-yellow-500 mt-1 block">
                            {formatDateStr(cycleRange.startDate)} - {formatDateStr(cycleRange.endDate)}
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-zinc-900 rounded-full h-2 mb-4 overflow-hidden border border-zinc-805">
                        <div 
                          className="bg-yellow-500 h-2 rounded-full transition-all duration-500" 
                          style={{ width: `${Math.min(100, stats.workingDays > 0 ? (stats.presentDays / stats.workingDays) * 100 : 0)}%` }}
                        />
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-[9px] px-2 py-0.5 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-400 font-semibold uppercase tracking-wider">
                          Cycle {cycleDayStr} - {cycleDayStr}
                        </span>
                        <div className="flex items-center gap-3 text-[10px] text-zinc-400 font-medium">
                          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> On Time: {stats.onTimeCount}</span>
                          <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Late: {stats.lateCount}</span>
                        </div>
                      </div>
                    </div>

                    {/* Averages Grid */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-lg">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Average Hours</span>
                        <span className="text-base font-bold text-white mt-1 block">{stats.avgHoursStr}</span>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-lg">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Avg Check-In</span>
                        <span className="text-base font-bold text-yellow-500 mt-1 block">{stats.avgCheckInStr}</span>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-lg">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">On-time Arrival</span>
                        <span className="text-base font-bold text-emerald-400 mt-1 block">{stats.onTimePercent}%</span>
                      </div>
                      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 shadow-lg">
                        <span className="text-[9px] text-zinc-500 font-bold uppercase tracking-wider block">Avg Check-out</span>
                        <span className="text-base font-bold text-white mt-1 block">{stats.avgCheckOutStr}</span>
                      </div>
                    </div>

                  </div>

                  {/* Column 3: My Attendance */}
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 flex flex-col shadow-xl min-h-[400px] justify-between">
                    <div className="w-full flex justify-between items-center mb-6">
                      <h3 className="text-base font-bold text-white">My Attendance</h3>
                      <button 
                        onClick={() => {
                          const cal = document.getElementById('attendance-calendar-anchor');
                          if (cal) cal.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="text-[11px] text-yellow-500 font-bold hover:underline"
                      >
                        View Stats
                      </button>
                    </div>

                    <div className="flex justify-center items-center my-6">
                      <div className="relative w-36 h-36 flex items-center justify-center bg-zinc-900/50 rounded-full border border-zinc-800">
                        <div className="text-center flex flex-col items-center">
                          <span className="text-3xl font-black text-white">{stats.presentDays}</span>
                          <span className="text-[9px] text-zinc-500 uppercase font-bold tracking-wider mt-0.5">Total Days</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3.5 border-t border-zinc-850 pt-5">
                      <div className="flex justify-between items-center text-xs font-medium">
                        <span className="flex items-center gap-2 text-zinc-400">
                          <span className="w-2 h-2 rounded-full bg-emerald-500" /> On Time
                        </span>
                        <span className="text-white font-bold">{stats.onTimeCount}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-medium">
                        <span className="flex items-center gap-2 text-zinc-400">
                          <span className="w-2 h-2 rounded-full bg-amber-500" /> Late
                        </span>
                        <span className="text-white font-bold">{stats.lateCount}</span>
                      </div>
                      <div className="flex justify-between items-center text-xs font-medium">
                        <span className="flex items-center gap-2 text-zinc-400">
                          <span className="w-2 h-2 rounded-full bg-red-500" /> Absent
                        </span>
                        <span className="text-white font-bold">{stats.absentCount}</span>
                      </div>
                    </div>
                  </div>

                </div>
              );
            })()}

            <div id="attendance-calendar-anchor" className="pt-2">
              {/* Attendance Calendar */}
              <AttendanceCalendar 
                allAttendance={allAttendance} 
                leaves={leaves} 
                workStatuses={workStatuses} 
                userShift={user?.shift}
                holidays={holidays}
                companyDetails={companyDetails}
                baseSalary={(user?.salaryStructure?.baseSalary || 0) + (user?.salaryStructure?.allowances || 0)}
              />
            </div>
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
                    🟢 Geolocation active. {address ? `Address: ${address}` : 'Coordinates verified.'}
                  </div>
                )}

                <form onSubmit={handleApplyLeave} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Start Date</label>
                      <input 
                        type="date" 
                        required 
                        min={localTodayStr}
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
                        min={localTodayStr}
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
                      <label className="text-xs text-zinc-400 block mb-1">Emergency Contact (Optional)</label>
                      <input 
                        type="text"
                        value={emergencyContact} 
                        onChange={(e) => setEmergencyContact(e.target.value)} 
                        placeholder="e.g. +91 999..."
                        className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-yellow-500" 
                      />
                    </div>
                    <div>
                      <label className="text-xs text-zinc-400 block mb-1">Handover Colleague (Optional)</label>
                      <input 
                        type="text" 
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
                      <table className="min-w-[850px] w-full text-left border-collapse text-xs">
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
                                <td className="p-3 whitespace-nowrap" title={l.requestedLocation || 'Unknown'}>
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
          
        <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-lg font-semibold text-yellow-500">My Assigned Tasks</h2>
            
            {/* Date Filter Input */}
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400 font-medium whitespace-nowrap">Filter by Assigned Date:</label>
              <input 
                type="date" 
                value={taskFilterDate} 
                onChange={(e) => { setTaskFilterDate(e.target.value); setTaskPage(1); }}
                className="bg-zinc-800 border border-zinc-700 text-xs text-white rounded-lg p-2 focus:outline-none focus:border-yellow-500"
              />
              {taskFilterDate && (
                <button 
                  onClick={() => { setTaskFilterDate(''); setTaskPage(1); }}
                  className="text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-2 py-2 rounded-lg border border-zinc-700"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {(() => {
            const filteredTasks = tasks.filter(task => {
              if (!taskFilterDate) return true;
              const taskDate = new Date(task.createdAt).toISOString().split('T')[0];
              return taskDate === taskFilterDate;
            });

            if (filteredTasks.length === 0) {
              return <p className="text-sm text-zinc-400 py-4 italic text-center">No tasks match your criteria.</p>;
            }

            const itemsPerPage = 3;
            const totalPages = Math.ceil(filteredTasks.length / itemsPerPage);
            const currentPage = Math.min(taskPage, totalPages);
            const startIndex = (currentPage - 1) * itemsPerPage;
            const endIndex = startIndex + itemsPerPage;
            const paginatedTasks = filteredTasks.slice(startIndex, endIndex);

            return (
              <div className="space-y-4">
                <div className="space-y-3 pr-2">
                  {paginatedTasks.map(task => (
                    <div key={task._id} className="bg-zinc-850 p-4 rounded-xl border border-zinc-750 hover:border-yellow-500/20 transition-all">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="text-white font-semibold text-base">{task.title}</h3>
                          <div className="text-[11px] text-zinc-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                            <span>📅 Assigned: {new Date(task.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                            {task.dueDate && (
                              <span className="text-yellow-500">⏰ Due: {new Date(task.dueDate).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                            )}
                          </div>
                        </div>
                        <select 
                          value={task.status} 
                          onChange={(e) => updateTaskStatus(task._id, e.target.value)} 
                          className={`text-xs px-2.5 py-1.5 rounded-lg font-semibold bg-zinc-900 border border-zinc-700 text-white focus:outline-none ${
                            task.status === 'Completed' ? 'text-emerald-400 border-emerald-500/30' : 
                            task.status === 'In Progress' ? 'text-blue-400 border-blue-500/30' : 'text-yellow-500 border-yellow-500/30'
                          }`}
                        >
                          <option value="Pending">Pending</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                      <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-900/40 p-3 rounded-lg border border-zinc-800/40">{task.description}</p>
                    </div>
                  ))}
                </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-white/5 pt-4 mt-2">
                    <span className="text-xs text-zinc-400">
                      Page <span className="font-semibold text-white">{currentPage}</span> of <span className="font-semibold text-white">{totalPages}</span> (Total {filteredTasks.length} tasks)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setTaskPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="px-3 py-1.5 bg-zinc-850 hover:bg-zinc-850 border border-zinc-750 rounded-lg text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setTaskPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="px-3 py-1.5 bg-zinc-850 hover:bg-zinc-850 border border-zinc-750 rounded-lg text-xs font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
        )}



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
