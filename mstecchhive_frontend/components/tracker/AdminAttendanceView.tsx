import React, { useState, useEffect } from 'react';
import ExcelJS from 'exceljs';

interface AdminAttendanceViewProps {
  token: string;
  backendUrl: string;
}

export default function AdminAttendanceView({ token, backendUrl }: AdminAttendanceViewProps) {
  const [attendance, setAttendance] = useState<any[]>([]);
  const [employeeSalaries, setEmployeeSalaries] = useState<Record<string, number>>({});
  const [companyPeriod, setCompanyPeriod] = useState({ start: '', end: '' });
  const [loading, setLoading] = useState(false);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      // Fetches all attendance if no employeeId is provided
      const res = await fetch(`${backendUrl}/api/attendance/history`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setAttendance(data.data);
      }
      
      try {
        const compRes = await fetch(`${backendUrl}/api/settings/company-details`, { headers: { 'Authorization': `Bearer ${token}` } });
        const compData = await compRes.json();
        if (compData.success && compData.data) {
          if (compData.data.salaryCycleStartDate && compData.data.salaryCycleEndDate) {
            setCompanyPeriod({ start: compData.data.salaryCycleStartDate, end: compData.data.salaryCycleEndDate });
          }
        }
      } catch (err) {
        console.error('Error fetching company details', err);
      }
      
      // Fetch salaries
      const salRes = await fetch(`${backendUrl}/api/salary/all`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const salData = await salRes.json();
      if (salData.success && salData.employees) {
        const salMap: Record<string, number> = {};
        salData.employees.forEach((emp: any) => {
          salMap[emp._id] = (emp.salaryStructure?.baseSalary || 0) + (emp.salaryStructure?.allowances || 0);
        });
        setEmployeeSalaries(salMap);
      }
    } catch (err) {
      console.error('Error fetching attendance', err);
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = async () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Attendance');

    sheet.columns = [
      { header: 'Employee Name', key: 'name', width: 25 },
      { header: 'Shift', key: 'shift', width: 15 },
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Check In', key: 'checkIn', width: 15 },
      { header: 'Check Out', key: 'checkOut', width: 15 },
      { header: 'Duration (Hrs)', key: 'duration', width: 15 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Location', key: 'location', width: 30 },
    ];

    // Styling header
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF333333' } };

    filteredAttendance.forEach((record, index) => {
      const row = sheet.addRow({
        name: record.employeeId ? `${record.employeeId.firstName} ${record.employeeId.lastName}` : 'Unknown',
        shift: record.employeeId?.shift?.name || 'No Shift',
        date: new Date(record.date).toLocaleDateString(),
        checkIn: record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-',
        checkOut: record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-',
        duration: record.totalWorkingHours || '-',
        status: record.status,
        location: record.location ? (record.location.address || (record.location.latitude ? `${record.location.latitude}, ${record.location.longitude}` : 'Not Available')) : 'Not Available'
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
    a.download = `Attendance_Report_${new Date().toLocaleDateString()}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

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
      start = new Date(companyPeriod.start);
      end = new Date(companyPeriod.end);
    }

    let weekOffCount = 0;
    const monthSaturdayCount: Record<string, number> = {}; 
    const tempDate = new Date(start);
    while (tempDate <= end) {
      const day = tempDate.getDay();
      const monthKey = `${tempDate.getFullYear()}-${tempDate.getMonth()}`;
      if (day === 0) { 
        weekOffCount++; 
      } else if (day === 6) { 
        if (!monthSaturdayCount[monthKey]) monthSaturdayCount[monthKey] = 0;
        monthSaturdayCount[monthKey]++;
        if (monthSaturdayCount[monthKey] === 2) { weekOffCount++; }
      }
      tempDate.setDate(tempDate.getDate() + 1);
    }
    
    const periodDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)) + 1;
    const workingDays = Math.max(1, periodDays - weekOffCount);

    const presentCount = attendance.filter(a => {
      if (a.employeeId?._id !== empId && a.employeeId !== empId) return false;
      const d = new Date(a.date);
      return d >= start && d <= recordDate;
    }).length;
    
    const accrued = Math.round((base / workingDays) * presentCount);
    return `₹${accrued.toLocaleString('en-IN')}`;
  };

  const filteredAttendance = attendance.filter(record => {
    const nameMatch = record.employeeId && `${record.employeeId.firstName} ${record.employeeId.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
    const recordDate = new Date(record.date).getTime();
    const startMatch = startDate ? recordDate >= new Date(startDate).getTime() : true;
    const endMatch = endDate ? recordDate <= new Date(endDate).getTime() : true;
    
    return nameMatch && startMatch && endMatch;
  });

  return (
    <div className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <h2 className="text-xl font-bold text-yellow-500">Attendance Records</h2>
        <button onClick={exportToExcel} className="px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors">
          Export to Excel
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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

      <div className="overflow-x-auto rounded-lg border border-zinc-800">
        <table className="w-full text-left text-sm text-zinc-400">
          <thead className="bg-zinc-800 text-zinc-300">
            <tr>
              <th className="px-4 py-3 font-medium bg-zinc-700/30">Employee</th>
              <th className="px-4 py-3 font-medium">Photo</th>
              <th className="px-4 py-3 font-medium">Shift</th>
              <th className="px-4 py-3 font-medium">Date</th>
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
              <tr><td colSpan={10} className="px-4 py-8 text-center">Loading...</td></tr>
            ) : filteredAttendance.length === 0 ? (
              <tr><td colSpan={10} className="px-4 py-8 text-center">No attendance records found.</td></tr>
            ) : (
              filteredAttendance.map((record, index) => (
                <tr key={record._id} className={`border-t border-zinc-800 ${index % 2 === 0 ? 'bg-zinc-900' : 'bg-zinc-800/50'}`}>
                  <td className="px-4 py-3 font-medium text-white bg-zinc-700/10">
                    {record.employeeId ? `${record.employeeId.firstName} ${record.employeeId.lastName}` : 'Unknown'}
                  </td>
                  <td className="px-4 py-3">
                    {record.photoUrl ? (
                      <a href={record.photoUrl} target="_blank" rel="noopener noreferrer">
                        <img 
                          src={record.photoUrl} 
                          alt="Check-in Photo" 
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
                  <td className="px-4 py-3">{record.checkInTime ? new Date(record.checkInTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</td>
                  <td className="px-4 py-3">{record.checkOutTime ? new Date(record.checkOutTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '-'}</td>
                  <td className="px-4 py-3 font-semibold text-yellow-500 bg-yellow-500/5">{record.totalWorkingHours || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      record.status === 'Present' ? 'bg-green-500/20 text-green-500' :
                      record.status === 'Late' ? 'bg-orange-500/20 text-orange-500' :
                      record.status === 'Early' ? 'bg-blue-500/20 text-blue-500' :
                      'bg-red-500/20 text-red-500'
                    }`}>
                      {record.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{record.workMode || 'OFFICE'}</td>
                  <td className="px-4 py-3 max-w-[200px]">
                    <div className="overflow-x-auto whitespace-nowrap scrollbar-thin scrollbar-thumb-zinc-700 pb-1" title={record.location?.address || (record.location?.latitude ? `${record.location.latitude}, ${record.location.longitude}` : 'Not Available')}>
                      {record.location?.address ? record.location.address : (record.location?.latitude ? `${record.location.latitude}, ${record.location.longitude}` : 'Not Available')}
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
    </div>
  );
}
