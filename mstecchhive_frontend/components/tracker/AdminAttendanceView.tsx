import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import ExcelJS from 'exceljs';

// ─── Types ────────────────────────────────────────────────────────────────────
interface EmployeeRef {
  _id: string;
  firstName: string;
  lastName: string;
  shift?: { name: string };
  profileImage?: string;
}

interface LocationData {
  address?: string;
  latitude?: number;
  longitude?: number;
}

interface AttendanceRecord {
  _id: string;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  totalWorkingHours?: number | string;
  status: string;
  workMode?: string;
  photoUrl?: string;
  location?: LocationData;
  employeeId?: EmployeeRef;
}

interface SalaryEmployee {
  _id: string;
  salaryStructure?: {
    baseSalary?: number;
    allowances?: number;
  };
}

interface AdminAttendanceViewProps {
  token: string;
  backendUrl: string;
}

export default function AdminAttendanceView({ token, backendUrl }: AdminAttendanceViewProps) {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [employeeSalaries, setEmployeeSalaries] = useState<Record<string, number>>({});
  const [companyPeriod, setCompanyPeriod] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Employee-wise export modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empModalSearch, setEmpModalSearch] = useState('');
  const [selectedEmployees, setSelectedEmployees] = useState<Set<string>>(new Set());

  const fetchAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${backendUrl}/api/attendance/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setAttendance(data.data);

      try {
        const compRes = await fetch(`${backendUrl}/api/settings/company-details`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const compData = await compRes.json();
        if (compData.success && compData.data?.salaryCycleStartDate && compData.data?.salaryCycleEndDate) {
          setCompanyPeriod({ start: compData.data.salaryCycleStartDate, end: compData.data.salaryCycleEndDate });
        }
      } catch (err) {
        console.error('Error fetching company details', err);
      }

      const salRes = await fetch(`${backendUrl}/api/salary/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const salData = await salRes.json();
      if (salData.success && salData.employees) {
        const salMap: Record<string, number> = {};
        salData.employees.forEach((emp: SalaryEmployee) => {
          salMap[emp._id] = (emp.salaryStructure?.baseSalary || 0) + (emp.salaryStructure?.allowances || 0);
        });
        setEmployeeSalaries(salMap);
      }
    } catch (err) {
      console.error('Error fetching attendance', err);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, token]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  // ─── Filtered Data ────────────────────────────────────────────────────────────

  const filteredAttendance = attendance.filter(record => {
    const nameMatch =
      record.employeeId &&
      `${record.employeeId.firstName} ${record.employeeId.lastName}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
    const recordTs = new Date(record.date).getTime();
    const startMatch = startDate ? recordTs >= new Date(startDate).getTime() : true;
    const endMatch   = endDate   ? recordTs <= new Date(endDate).getTime()   : true;
    return nameMatch && startMatch && endMatch;
  });

  // ─── Helpers ─────────────────────────────────────────────────────────────────

  const fmtDate = (dateStr: string) =>
    dateStr
      ? new Date(dateStr).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : '-';

  const getDayName = (dateStr: string) =>
    dateStr ? new Date(dateStr).toLocaleDateString('en-IN', { weekday: 'long' }) : '-';

  const fmtTime = (timeStr: string) =>
    timeStr ? new Date(timeStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';

  const getLocation = (record: AttendanceRecord) =>
    record.location?.address ||
    (record.location?.latitude ? `${record.location.latitude}, ${record.location.longitude}` : 'Not Available');

  const getMonthKey = (dateStr: string) => {
    const d = new Date(dateStr);
    return `${d.getFullYear()}-${d.getMonth()}`;
  };

  const applyHeaderStyle = (sheet: ExcelJS.Worksheet, rowNum: number) => {
    const hdr = sheet.getRow(rowNum);
    hdr.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    hdr.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1A1A2E' } };
    hdr.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    hdr.height = 22;
  };

  const addMetaRow = (sheet: ExcelJS.Worksheet, label: string, value: string, colCount: number) => {
    const row = sheet.addRow([label, value]);
    row.getCell(1).font = { bold: true, color: { argb: 'FF888888' }, size: 9 };
    row.getCell(2).font = { bold: true, color: { argb: 'FF333333' }, size: 9 };
    if (colCount > 2) sheet.mergeCells(row.number, 2, row.number, colCount);
  };

  const rangeLabel =
    startDate && endDate ? `${fmtDate(startDate)}  →  ${fmtDate(endDate)}`
    : startDate          ? `From ${fmtDate(startDate)}`
    : endDate            ? `Up to ${fmtDate(endDate)}`
    : 'All Records';

  const dateTag =
    startDate && endDate
      ? `${startDate}_to_${endDate}`
      : new Date().toISOString().split('T')[0];

  // ─── All-records Export ───────────────────────────────────────────────────────

  const exportToExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'MSTechHive';
    workbook.created = new Date();
    const sheet = workbook.addWorksheet('Attendance');

    // Title
    sheet.addRow(['MS Tech Hive – Attendance Report']);
    sheet.mergeCells('A1:H1');
    const titleRow = sheet.getRow(1);
    titleRow.getCell(1).font = { bold: true, size: 14, color: { argb: 'FF1A1A2E' } };
    titleRow.height = 28;

    // Meta
    addMetaRow(sheet, 'Date Range :', rangeLabel, 8);
    addMetaRow(sheet, 'Generated On :', new Date().toLocaleString('en-IN'), 8);
    addMetaRow(sheet, 'Total Records :', String(filteredAttendance.length), 8);
    sheet.addRow([]); // spacer

    // Column header (row 6)
    sheet.addRow(['Employee Name', 'Shift', 'Date', 'Day', 'Check In', 'Check Out', 'Duration (Hrs)', 'Status', 'Location']);
    applyHeaderStyle(sheet, sheet.lastRow!.number);

    sheet.columns = [
      { key: 'name',     width: 26 },
      { key: 'shift',    width: 16 },
      { key: 'date',     width: 15 },
      { key: 'day',      width: 15 },
      { key: 'checkIn',  width: 14 },
      { key: 'checkOut', width: 14 },
      { key: 'duration', width: 15 },
      { key: 'status',   width: 13 },
      { key: 'location', width: 42 },
    ];

    let prevMonth = '';
    filteredAttendance.forEach((record, idx) => {
      const monthKey = getMonthKey(record.date);
      if (prevMonth && prevMonth !== monthKey) {
        sheet.addRow([]); // empty separator between months
      }
      prevMonth = monthKey;

      const row = sheet.addRow([
        record.employeeId ? `${record.employeeId.firstName} ${record.employeeId.lastName}` : 'Unknown',
        record.employeeId?.shift?.name || 'No Shift',
        fmtDate(record.date),
        getDayName(record.date),
        fmtTime(record.checkInTime || ''),
        fmtTime(record.checkOutTime || ''),
        record.totalWorkingHours ?? '-',
        record.status,
        getLocation(record),
      ]);
      row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFF9F9F9' : 'FFFFFFFF' } };
    });

    const buffer = await workbook.xlsx.writeBuffer();
    triggerDownload(buffer, `Attendance_Report_${dateTag}.xlsx`);
  };

  // ─── Employee-wise Export ─────────────────────────────────────────────────────

  // Unique employee names from filtered records
  const uniqueEmployees = Array.from(
    new Map(
      filteredAttendance
        .filter(r => r.employeeId)
        .map(r => [
          r.employeeId!._id,
          `${r.employeeId!.firstName} ${r.employeeId!.lastName}`.trim(),
        ])
    ).entries()
  ).map(([id, name]) => ({ id, name }));

  const openEmpModal = () => {
    setSelectedEmployees(new Set(uniqueEmployees.map(e => e.name)));
    setEmpModalSearch('');
    setEmpModalOpen(true);
  };

  const toggleEmployee = (name: string) => {
    setSelectedEmployees(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const exportEmployeeWise = async () => {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'MSTechHive';
    workbook.created = new Date();

    // Group by employee name — only selected employees
    const grouped: Record<string, AttendanceRecord[]> = {};
    filteredAttendance.forEach(record => {
      const empName = record.employeeId
        ? `${record.employeeId.firstName} ${record.employeeId.lastName}`.trim()
        : 'Unknown';
      if (!selectedEmployees.has(empName)) return; // skip unselected
      if (!grouped[empName]) grouped[empName] = [];
      grouped[empName].push(record);
    });

    if (Object.keys(grouped).length === 0) {
      alert('No records found for the selected employees.');
      return;
    }

    const sheet = workbook.addWorksheet('Employee-wise Attendance');

    sheet.columns = [
      { key: 'date',     width: 15 },
      { key: 'day',      width: 15 },
      { key: 'shift',    width: 16 },
      { key: 'checkIn',  width: 14 },
      { key: 'checkOut', width: 14 },
      { key: 'duration', width: 15 },
      { key: 'status',   width: 13 },
      { key: 'location', width: 42 },
    ];

    Object.entries(grouped).forEach(([empName, records], empIndex) => {
      // Add spacing between employees
      if (empIndex > 0) {
        sheet.addRow([]);
        sheet.addRow([]);
        sheet.addRow([]);
      }

      // Title
      const titleRow = sheet.addRow([`${empName} – Attendance Report`]);
      sheet.mergeCells(titleRow.number, 1, titleRow.number, 8);
      titleRow.getCell(1).font = { bold: true, size: 13, color: { argb: 'FF1A1A2E' } };
      titleRow.height = 26;

      // Meta
      addMetaRow(sheet, 'Employee :', empName, 8);
      addMetaRow(sheet, 'Date Range :', rangeLabel, 8);
      addMetaRow(sheet, 'Total Records :', String(records.length), 8);
      addMetaRow(sheet, 'Generated On :', new Date().toLocaleString('en-IN'), 8);
      sheet.addRow([]); // spacer

      // Column header
      const headerRow = sheet.addRow(['Date', 'Day', 'Shift', 'Check In', 'Check Out', 'Duration (Hrs)', 'Status', 'Location']);
      applyHeaderStyle(sheet, headerRow.number);

      let prevMonth = '';
      records.forEach((record, idx) => {
        const monthKey = getMonthKey(record.date);

        if (prevMonth && prevMonth !== monthKey) {
          // Empty separator row
          const spacer = sheet.addRow([]);
          spacer.height = 8;
          // Month label row
          const monthLabel = new Date(record.date).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
          const labelRow = sheet.addRow([`── ${monthLabel} ──`]);
          sheet.mergeCells(labelRow.number, 1, labelRow.number, 8);
          labelRow.getCell(1).font = { bold: true, italic: true, color: { argb: 'FF4444AA' }, size: 10 };
          labelRow.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEEEEFF' } };
          labelRow.getCell(1).alignment = { horizontal: 'center' };
        }
        prevMonth = monthKey;

        const row = sheet.addRow([
          fmtDate(record.date),
          getDayName(record.date),
          record.employeeId?.shift?.name || 'No Shift',
          fmtTime(record.checkInTime || ''),
          fmtTime(record.checkOutTime || ''),
          record.totalWorkingHours ?? '-',
          record.status,
          getLocation(record),
        ]);
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFF9F9F9' : 'FFFFFFFF' } };
      });
    });

    const buffer = await workbook.xlsx.writeBuffer();
    
    let fileName = `Attendance_EmployeeWise_${dateTag}.xlsx`;
    const selectedArr = Array.from(selectedEmployees);
    if (selectedArr.length === 1) {
      fileName = `Attendance_Report_${dateTag} ${selectedArr[0]}.xlsx`;
    }
    
    triggerDownload(buffer, fileName);
    setEmpModalOpen(false);
  };

  const triggerDownload = (buffer: ArrayBuffer, filename: string) => {
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // ─── Accrued Salary ───────────────────────────────────────────────────────────

  const calculateAccruedSalary = (empId: string, dateStr: string) => {
    const base = employeeSalaries[empId];
    if (!base) return '-';

    const recordDate = new Date(dateStr);
    let start = new Date(recordDate.getFullYear(), recordDate.getMonth(), 1);
    let end = new Date(recordDate.getFullYear(), recordDate.getMonth() + 1, 0);

    if (startDate && endDate) {
      start = new Date(startDate);
      end = new Date(endDate);
    } else if (companyPeriod.start && companyPeriod.end) {
      const sDate = new Date(companyPeriod.start);
      const eDate = new Date(companyPeriod.end);
      const startDay = sDate.getDate();
      const endDay = eDate.getDate();
      
      const year = recordDate.getFullYear();
      const month = recordDate.getMonth();
      
      const startA = new Date(year, month - 1, startDay, 0, 0, 0, 0);
      const endA = new Date(year, month, endDay, 23, 59, 59, 999);
      
      const startB = new Date(year, month, startDay, 0, 0, 0, 0);
      const endB = new Date(year, month + 1, endDay, 23, 59, 59, 999);
      
      if (recordDate >= startA && recordDate <= endA) {
        start = startA;
        end = endA;
      } else {
        start = startB;
        end = endB;
      }
      // normalize to local midnight
      start = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      end = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    }

    let weekOffCount = 0;
    const monthSaturdayCount: Record<string, number> = {};
    const tempDate = new Date(start);
    while (tempDate <= end) {
      const day = tempDate.getDay();
      const mk = `${tempDate.getFullYear()}-${tempDate.getMonth()}`;
      if (day === 0) {
        weekOffCount++;
      } else if (day === 6) {
        if (!monthSaturdayCount[mk]) monthSaturdayCount[mk] = 0;
        monthSaturdayCount[mk]++;
        if (monthSaturdayCount[mk] === 2) weekOffCount++;
      }
      tempDate.setDate(tempDate.getDate() + 1);
    }

    const periodDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
    const workingDays = Math.max(1, periodDays - weekOffCount);

    const presentCount = attendance.filter(a => {
      if (a.employeeId?._id !== empId) return false;
      const d = new Date(a.date);
      return d >= start && d <= recordDate;
    }).length;

    const accrued = Math.round((base / workingDays) * presentCount);
    return `₹${accrued.toLocaleString('en-IN')}`;
  };


  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-yellow-500">Attendance Records</h2>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={exportToExcel}
            className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
          >
            📥 Export to Excel
          </button>
          <button
            onClick={openEmpModal}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            👤 Employee-wise Excel
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Search Employee</label>
          <input
            type="text"
            placeholder="Search by name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-500 mb-1">Start Date</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-zinc-500 mb-1">End Date</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-sm"
          />
        </div>
      </div>

      {/* Active range badge */}
      {(startDate || endDate) && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-xs bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 px-3 py-1 rounded-full">
            📅 {startDate ? fmtDate(startDate) : '…'} → {endDate ? fmtDate(endDate) : '…'}
            &nbsp;·&nbsp;
            <strong>{filteredAttendance.length}</strong> records
          </span>
          <button
            onClick={() => { setStartDate(''); setEndDate(''); }}
            className="text-xs text-zinc-500 hover:text-red-400 transition-colors"
          >
            ✕ Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-zinc-800">
        <table className="w-full text-left text-sm text-zinc-400">
          <thead className="bg-zinc-800 text-zinc-300">
            <tr>
              <th className="px-4 py-3 font-medium bg-zinc-700/30">Employee</th>
              <th className="px-4 py-3 font-medium">Photo</th>
              <th className="px-4 py-3 font-medium">Shift</th>
              <th className="px-4 py-3 font-medium">Date</th>
              <th className="px-4 py-3 font-medium">Day</th>
              <th className="px-4 py-3 font-medium">Check In</th>
              <th className="px-4 py-3 font-medium">Check Out</th>
              <th className="px-4 py-3 font-medium text-yellow-500 bg-yellow-500/10">Duration (Hrs)</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Mode</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium text-emerald-500 bg-emerald-500/10">Accrued Salary</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={12} className="px-4 py-8 text-center">Loading...</td></tr>
            ) : filteredAttendance.length === 0 ? (
              <tr><td colSpan={12} className="px-4 py-8 text-center">No attendance records found.</td></tr>
            ) : (
              filteredAttendance.map((record, index) => (
                <tr
                  key={record._id}
                  className={`border-t border-zinc-800 ${index % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/50'}`}
                >
                  <td className="px-4 py-3 font-medium text-white bg-zinc-700/10">
                    {record.employeeId ? `${record.employeeId.firstName} ${record.employeeId.lastName}` : 'Unknown'}
                  </td>
                  <td className="px-4 py-3">
                    {record.photoUrl ? (
                      <a href={record.photoUrl} target="_blank" rel="noopener noreferrer">
                        <Image
                          src={record.photoUrl}
                          alt="Check-in Photo"
                          width={40}
                          height={40}
                          unoptimized
                          className="w-10 h-10 object-cover rounded-lg border border-zinc-700 hover:scale-110 transition-transform cursor-pointer"
                        />
                      </a>
                    ) : (
                      <span className="text-zinc-600 text-xs">No Photo</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-zinc-300 font-medium">
                    {record.employeeId?.shift?.name || 'No Shift'}
                  </td>
                  <td className="px-4 py-3">{new Date(record.date).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-zinc-400">{getDayName(record.date)}</td>
                  <td className="px-4 py-3">
                    {record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                  </td>
                  <td className="px-4 py-3">
                    {record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                  </td>
                  <td className="px-4 py-3 font-semibold text-yellow-500 bg-yellow-500/5">
                    {record.totalWorkingHours || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      record.status === 'Present' ? 'bg-green-500/20 text-green-500' :
                      record.status === 'Late'    ? 'bg-orange-500/20 text-orange-500' :
                      record.status === 'Early'   ? 'bg-blue-500/20 text-blue-500' :
                      'bg-red-500/20 text-red-500'
                    }`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{record.workMode || 'OFFICE'}</td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <div
                      className="overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-zinc-700 pb-1"
                      title={getLocation(record)}
                    >
                      {getLocation(record)}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-bold text-emerald-400 bg-emerald-500/5">
                    {record.employeeId ? calculateAccruedSalary(record.employeeId._id, record.date) : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* Employee Selection Modal */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-md shadow-2xl flex flex-col max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/50">
              <h3 className="text-lg font-bold text-white">Select Employees</h3>
              <button onClick={() => setEmpModalOpen(false)} className="text-zinc-400 hover:text-white transition-colors">✕</button>
            </div>
            
            <div className="p-4 border-b border-zinc-800">
              <input
                type="text"
                placeholder="Search employees..."
                value={empModalSearch}
                onChange={(e) => setEmpModalSearch(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-white text-sm"
              />
            </div>

            <div className="p-2 overflow-y-auto flex-1">
              {uniqueEmployees
                .filter(emp => emp.name.toLowerCase().includes(empModalSearch.toLowerCase()))
                .map(emp => (
                  <label key={emp.id} className="flex items-center gap-3 p-2 hover:bg-zinc-800/50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEmployees.has(emp.name)}
                      onChange={() => toggleEmployee(emp.name)}
                      className="w-4 h-4 rounded border-zinc-700 bg-zinc-800 text-blue-500 focus:ring-blue-500/20"
                    />
                    <span className="text-zinc-300 text-sm">{emp.name}</span>
                  </label>
                ))}
              {uniqueEmployees.length === 0 && (
                <div className="p-4 text-center text-sm text-zinc-500">No employees found in the current date range.</div>
              )}
            </div>

            <div className="p-4 border-t border-zinc-800 flex justify-between items-center bg-zinc-800/50">
              <div className="text-xs text-zinc-400">
                {selectedEmployees.size} selected
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedEmployees(new Set(uniqueEmployees.map(e => e.name)))}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  Select All
                </button>
                <button
                  onClick={() => setSelectedEmployees(new Set())}
                  className="px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
                >
                  Deselect All
                </button>
                <button
                  onClick={exportEmployeeWise}
                  disabled={selectedEmployees.size === 0}
                  className="px-4 py-1.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Download Excel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
