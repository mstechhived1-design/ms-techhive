'use client';

import React, { useState, useEffect } from 'react';
import { 
  Loader2, Search, Calendar, Filter, Check, X, ChevronLeft, ChevronRight, 
  Download, ArrowUpDown, UserCheck, Clock, Trash2, Archive, ChevronDown 
} from 'lucide-react';
import ExcelJS from 'exceljs';

export default function AdminLeavesView({ token, backendUrl }: { token: string, backendUrl: string }) {
  // Data State
  const [leaves, setLeaves] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Pagination & Controls State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [sortFilter, setSortFilter] = useState('Newest');
  const [datePreset, setDatePreset] = useState('');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [totalPages, setTotalPages] = useState(1);

  // Selection & UI State
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectedLeave, setSelectedLeave] = useState<any | null>(null);
  const [showDetailsPanel, setShowDetailsPanel] = useState(false);
  const [adminRemarks, setAdminRemarks] = useState('');
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Stats Counters
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    cancelled: 0
  });

  useEffect(() => {
    fetchLeaves();
  }, [page, limit, statusFilter, typeFilter, deptFilter, roleFilter, sortFilter, datePreset, customStart, customEnd, token]);

  // Fetch leaves from API with filters
  const fetchLeaves = async () => {
    setLoading(true);
    try {
      let url = `${backendUrl}/api/leaves?page=${page}&limit=${limit}&sortBy=${sortFilter}`;
      
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      if (statusFilter) url += `&status=${statusFilter}`;
      if (typeFilter) url += `&type=${typeFilter}`;
      if (deptFilter) url += `&department=${encodeURIComponent(deptFilter)}`;
      if (roleFilter) url += `&role=${roleFilter}`;
      
      if (datePreset) {
        url += `&datePreset=${datePreset}`;
      } else if (customStart && customEnd) {
        url += `&startDate=${customStart}&endDate=${customEnd}`;
      }

      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      
      if (data.success) {
        setLeaves(data.data || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
        
        // Calculate dynamic stats from all records
        calculateStatsSummary(data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch leaves', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateStatsSummary = (leavesList: any[]) => {
    // Note: Normally, this would be computed by a dedicated stats API,
    // but we can generate local calculations based on history for UI richness.
    const counts = leavesList.reduce((acc: any, curr: any) => {
      acc.total++;
      if (curr.status === 'Pending') acc.pending++;
      else if (curr.status === 'Approved') acc.approved++;
      else if (curr.status === 'Rejected') acc.rejected++;
      else if (curr.status === 'Cancelled' || curr.status === 'Withdrawn') acc.cancelled++;
      return acc;
    }, { total: 0, pending: 0, approved: 0, rejected: 0, cancelled: 0 });
    
    setStats(counts);
  };

  // Perform a search query manually or trigger on type
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLeaves();
  };

  // Single approval or rejection
  const handleLeaveAction = async (leaveId: string, status: 'Approved' | 'Rejected', remarksText?: string) => {
    setActionLoading(true);
    setMessage('');
    try {
      const res = await fetch(`${backendUrl}/api/leaves/${leaveId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status, 
          actionReason: remarksText || adminRemarks || 'Processed by Administrator'
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Leave request successfully ${status.toLowerCase()}`);
        setIsError(false);
        setAdminRemarks('');
        setShowDetailsPanel(false);
        setSelectedLeave(null);
        fetchLeaves();
      } else {
        setMessage(data.error || 'Failed to update leave request');
        setIsError(true);
      }
    } catch (err) {
      console.error(err);
      setMessage('Server error processing leave request');
      setIsError(true);
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk Actions
  const handleBulkAction = async (action: 'Approve' | 'Reject') => {
    if (selectedIds.size === 0) return;
    const confirmAction = confirm(`Are you sure you want to bulk ${action.toLowerCase()} ${selectedIds.size} leave requests?`);
    if (!confirmAction) return;

    setActionLoading(true);
    try {
      const endpoint = action === 'Approve' ? '/bulk-approve' : '/bulk-reject';
      const res = await fetch(`${backendUrl}/api/leaves${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          remarks: `Bulk ${action}d by Admin`
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Successfully ${action.toLowerCase()}d ${selectedIds.size} leave requests`);
        setIsError(false);
        setSelectedIds(new Set());
        fetchLeaves();
      } else {
        setMessage(data.error || 'Bulk operation failed');
        setIsError(true);
      }
    } catch (err) {
      console.error(err);
      setMessage('Bulk operation server error');
      setIsError(true);
    } finally {
      setActionLoading(false);
    }
  };

  // Select all checkboxes on current page
  const toggleSelectAll = () => {
    if (selectedIds.size === leaves.length) {
      setSelectedIds(new Set());
    } else {
      const newIds = new Set<string>();
      leaves.forEach(l => {
        if (l.status === 'Pending') newIds.add(l._id);
      });
      setSelectedIds(newIds);
    }
  };

  const toggleSelectRow = (id: string) => {
    const newIds = new Set(selectedIds);
    if (newIds.has(id)) {
      newIds.delete(id);
    } else {
      newIds.add(id);
    }
    setSelectedIds(newIds);
  };

  // Export filtered dataset to formatted Excel workbook
  const handleExportData = async () => {
    if (leaves.length === 0) return;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'MS Tech Hive HRMS';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Leaves Report');

    // ── Column Definitions ──────────────────────────────────────────────────
    sheet.columns = [
      { header: 'Leave ID',       key: 'leaveId',      width: 16 },
      { header: 'Employee Name',  key: 'name',          width: 24 },
      { header: 'Employee ID',    key: 'empId',         width: 14 },
      { header: 'Department',     key: 'department',    width: 22 },
      { header: 'Designation',    key: 'designation',   width: 24 },
      { header: 'Leave Type',     key: 'leaveType',     width: 18 },
      { header: 'Duration',       key: 'duration',      width: 12 },
      { header: 'Start Date',     key: 'startDate',     width: 14 },
      { header: 'End Date',       key: 'endDate',       width: 14 },
      { header: 'Total Days',     key: 'totalDays',     width: 12 },
      { header: 'Location',       key: 'location',      width: 30 },
      { header: 'Status',         key: 'status',        width: 14 },
      { header: 'Applied On',     key: 'appliedOn',     width: 22 },
    ];

    // ── Header Row Styling (charcoal bg + bold white text) ─────────────────
    const headerRow = sheet.getRow(1);
    headerRow.font  = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill  = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF333333' } };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
    headerRow.height = 22;

    // Add a thin border to every header cell
    headerRow.eachCell(cell => {
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FF555555' } },
        left:   { style: 'thin', color: { argb: 'FF555555' } },
        bottom: { style: 'thin', color: { argb: 'FF555555' } },
        right:  { style: 'thin', color: { argb: 'FF555555' } },
      };
    });

    // ── Status column colour map ────────────────────────────────────────────
    const statusFill: Record<string, { bg: string; fg: string }> = {
      Approved:  { bg: 'FFD4EDDA', fg: 'FF155724' },   // soft green
      Pending:   { bg: 'FFFFF3CD', fg: 'FF856404' },   // soft yellow
      Rejected:  { bg: 'FFF8D7DA', fg: 'FF721C24' },   // soft red
      Cancelled: { bg: 'FFE2E3E5', fg: 'FF383D41' },   // soft grey
      Withdrawn: { bg: 'FFE2E3E5', fg: 'FF383D41' },   // soft grey
    };

    // ── Data Rows ───────────────────────────────────────────────────────────
    leaves.forEach((l, index) => {
      const row = sheet.addRow({
        leaveId:     l.leaveNumber    || 'N/A',
        name:        l.employeeName   || 'N/A',
        empId:       l.employeeId?.empId || 'N/A',
        department:  l.employeeDepartment  || 'N/A',
        designation: l.employeeDesignation || 'N/A',
        leaveType:   l.leaveCategory  || l.type || 'N/A',
        duration:    l.leaveDuration  || 'Full Day',
        startDate:   new Date(l.startDate).toLocaleDateString('en-GB'),
        endDate:     new Date(l.endDate).toLocaleDateString('en-GB'),
        totalDays:   l.totalDays      || 1,
        location:    l.requestedLocation || 'Unknown',
        status:      l.status,
        appliedOn:   l.appliedOn ? new Date(l.appliedOn).toLocaleString() : 'N/A',
      });

      // Alternating row background (matches Attendance & Payroll sheets)
      // Note: status cell fill is overridden explicitly below, no need to skip it here
      if (index % 2 === 0) {
        row.eachCell(cell => {
          if (!cell.value) return;
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
        });
      }

      // Colour-code the Status cell (column 12)
      const statusCell = row.getCell(12);
      const colours   = statusFill[l.status] || { bg: 'FFE2E3E5', fg: 'FF383D41' };
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colours.bg } };
      statusCell.font = { bold: true, color: { argb: colours.fg }, size: 10 };
      statusCell.alignment = { horizontal: 'center', vertical: 'middle' };

      // Subtle border on every cell
      row.eachCell(cell => {
        cell.border = {
          top:    { style: 'hair', color: { argb: 'FFE0E0E0' } },
          left:   { style: 'hair', color: { argb: 'FFE0E0E0' } },
          bottom: { style: 'hair', color: { argb: 'FFE0E0E0' } },
          right:  { style: 'hair', color: { argb: 'FFE0E0E0' } },
        };
      });
    });

    // ── Download ────────────────────────────────────────────────────────────
    const buffer = await workbook.xlsx.writeBuffer();
    const blob   = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url    = window.URL.createObjectURL(blob);
    const a      = document.createElement('a');
    a.href       = url;
    a.download   = `mstechhive_leaves_export_${Date.now()}.xlsx`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const datePresets = ['Today', 'Yesterday', 'This Week', 'This Month', 'This Year'];
  const leaveTypes = ['Casual', 'Sick', 'Emergency', 'Paid', 'Unpaid', 'Maternity', 'Paternity', 'Comp Off', 'Work From Home', 'Other'];
  const departments = ['CMO', 'Marketing', 'Sales', 'HR', 'Developer', 'Accounts', 'BPO Executive', 'Intern', 'Hospital Visit Teams'];

  return (
    <div className="space-y-6 mt-6">
      {/* Statistics counters */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { title: 'Total Leave Requests', value: total, color: 'text-zinc-400' },
          { title: 'Pending Review', value: stats.pending, color: 'text-yellow-400' },
          { title: 'Approved Leaves', value: stats.approved, color: 'text-emerald-400' },
          { title: 'Rejected Leaves', value: stats.rejected, color: 'text-rose-400' },
          { title: 'Cancelled Requests', value: stats.cancelled, color: 'text-zinc-500' }
        ].map((card, idx) => (
          <div key={idx} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl shadow-md flex flex-col justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-zinc-500 mb-2">{card.title}</span>
            <span className={`text-2xl font-black ${card.color}`}>{card.value}</span>
          </div>
        ))}
      </div>

      {/* Alert Messaging */}
      {message && (
        <div className={`p-4 rounded-lg text-sm font-semibold border ${isError ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-green-500/10 border-green-500/20 text-green-400'}`}>
          {message}
        </div>
      )}

      {/* Filters Dashboard Panel */}
      <div className="bg-zinc-950 border border-zinc-850 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
          <h3 className="font-bold text-white text-base flex items-center gap-2">
            <Filter className="w-4 h-4 text-yellow-500" /> Filter & Search Engine
          </h3>
          <div className="flex items-center gap-2">
            <button 
              type="button"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="bg-zinc-900 border border-zinc-800 text-yellow-500 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition hover:bg-zinc-800"
            >
              <Filter className="w-3.5 h-3.5" />
              {showMobileFilters ? 'Hide Filters' : 'Show Filters'}
            </button>
            <button 
              onClick={handleExportData}
              className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Download className="w-4 h-4" /> Export Excel
            </button>
            <button 
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setTypeFilter('');
                setDeptFilter('');
                setRoleFilter('');
                setDatePreset('');
                setCustomStart('');
                setCustomEnd('');
                setPage(1);
              }}
              className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-yellow-500 px-3 py-1.5 rounded-lg text-xs font-bold transition"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* ── Filters: 2 per row on mobile/tablet, 4 per row on desktop ─── */}
        <form onSubmit={handleSearchSubmit} className={`gap-3 ${showMobileFilters ? 'grid grid-cols-2 lg:grid-cols-4' : 'hidden'}`}>

          {/* Row 1 — Search | Status */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Search</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Name, ID, Position..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-8 pr-3 py-2 text-xs text-white focus:outline-none focus:border-yellow-500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Withdrawn">Withdrawn</option>
            </select>
          </div>

          {/* Row 2 — Leave Type | Department */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Leave Type</label>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="">All Leave Types</option>
              {leaveTypes.map(t => <option key={t} value={t}>{t} Leave</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Department</label>
            <select
              value={deptFilter}
              onChange={(e) => { setDeptFilter(e.target.value); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="">All Departments</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {/* Row 3 — Start Date | End Date */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Start Date</label>
            <input
              type="date"
              value={customStart}
              disabled={!!datePreset}
              onChange={(e) => { setCustomStart(e.target.value); setDatePreset(''); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500 disabled:opacity-40 disabled:cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">End Date</label>
            <input
              type="date"
              value={customEnd}
              disabled={!!datePreset}
              onChange={(e) => { setCustomEnd(e.target.value); setDatePreset(''); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500 disabled:opacity-40 disabled:cursor-not-allowed"
            />
          </div>

          {/* Row 4 — Date Preset | Sort */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Date Preset</label>
            <select
              value={datePreset}
              onChange={(e) => { setDatePreset(e.target.value); setCustomStart(''); setCustomEnd(''); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="">All Date Presets</option>
              {datePresets.map(preset => <option key={preset} value={preset}>{preset}</option>)}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Sort By</label>
            <select
              value={sortFilter}
              onChange={(e) => { setSortFilter(e.target.value); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="Newest">Newest First</option>
              <option value="Oldest">Oldest First</option>
              <option value="Longest Leave">Longest Leave Duration</option>
              <option value="Shortest Leave">Shortest Leave Duration</option>
              <option value="Recently Approved">Recently Approved First</option>
              <option value="Recently Rejected">Recently Rejected First</option>
              <option value="Employee Name A-Z">Employee Name A-Z</option>
              <option value="Employee Name Z-A">Employee Name Z-A</option>
            </select>
          </div>

          {/* Row 5 — Role | (empty / future filter) */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Role</label>
            <select
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-yellow-500"
            >
              <option value="">All Roles</option>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </select>
          </div>

        </form>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="bg-zinc-950 border border-yellow-500/20 p-4 rounded-xl flex items-center justify-between shadow-lg">
          <div className="text-xs font-bold text-yellow-500">
            Selected {selectedIds.size} request(s)
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => handleBulkAction('Approve')}
              disabled={actionLoading}
              className="bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-black font-bold text-xs px-4 py-2 rounded-lg transition"
            >
              Bulk Approve
            </button>
            <button 
              onClick={() => handleBulkAction('Reject')}
              disabled={actionLoading}
              className="bg-rose-500/20 border border-rose-500/30 text-rose-400 hover:bg-rose-500 hover:text-white font-bold text-xs px-4 py-2 rounded-lg transition"
            >
              Bulk Reject
            </button>
          </div>
        </div>
      )}

      {/* Main Table Panel */}
      <div className="bg-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-10 h-10 animate-spin text-yellow-500" />
          </div>
        ) : leaves.length === 0 ? (
          <div className="text-center py-16 text-zinc-500 italic text-sm">
            No leave requests matching the filters were found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-zinc-900 border-b border-zinc-800 text-[10px] text-zinc-400 uppercase tracking-wider font-bold">
                  <th className="p-4 w-10 text-center">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.size === leaves.length && leaves.length > 0} 
                      onChange={toggleSelectAll} 
                      className="rounded border-zinc-700 bg-zinc-800 accent-yellow-500"
                    />
                  </th>
                  <th className="p-4">Leave ID</th>
                  <th className="p-4">Employee</th>
                  <th className="p-4">Department & Position</th>
                  <th className="p-4">Leave details</th>
                  <th className="p-4">Dates</th>
                  <th className="p-4">Location</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {leaves.map((l: any) => {
                  let statusColor = 'bg-zinc-800 text-zinc-400';
                  if (l.status === 'Approved') statusColor = 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
                  else if (l.status === 'Pending') statusColor = 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20';
                  else if (l.status === 'Rejected') statusColor = 'bg-rose-500/10 text-rose-400 border border-rose-500/20';
                  else if (l.status === 'Cancelled' || l.status === 'Withdrawn') statusColor = 'bg-zinc-800 text-zinc-500 border border-zinc-700/50';

                  const emp = l.employeeId || {};

                  return (
                    <tr key={l._id} className="hover:bg-zinc-900/40 text-zinc-300">
                      <td className="p-4 text-center">
                        <input 
                          type="checkbox" 
                          disabled={l.status !== 'Pending'}
                          checked={selectedIds.has(l._id)} 
                          onChange={() => toggleSelectRow(l._id)} 
                          className="rounded border-zinc-700 bg-zinc-800 accent-yellow-500 disabled:opacity-30"
                        />
                      </td>
                      <td className="p-4 font-bold text-zinc-400">{l.leaveNumber || 'N/A'}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img 
                            src={l.employeeProfilePhoto || emp.profileImage || '/images/hero-character.png'} 
                            alt="Profile" 
                            className="w-8 h-8 rounded-full object-cover border border-zinc-800"
                          />
                          <div>
                            <div className="font-bold text-white">{l.employeeName || `${emp.firstName || ''} ${emp.lastName || ''}`}</div>
                            <div className="text-[10px] text-zinc-500">ID: {emp.empId || 'N/A'}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-zinc-200">{l.employeeDesignation || emp.position || 'N/A'}</div>
                        <div className="text-[10px] text-zinc-500">{l.employeeDepartment || emp.department || 'N/A'}</div>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-white">{l.leaveCategory || l.type} ({l.leaveDuration || 'Full Day'})</div>
                        <div className="text-[10px] text-yellow-500 font-bold">{l.totalDays || 1} day(s)</div>
                      </td>
                      <td className="p-4">
                        <div className="text-zinc-300">{new Date(l.startDate).toLocaleDateString()}</div>
                        <div className="text-[10px] text-zinc-500">to {new Date(l.endDate).toLocaleDateString()}</div>
                      </td>
                      <td className="p-4 truncate max-w-[130px]" title={l.requestedLocation}>
                        {l.requestedLocation || 'Unknown'}
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusColor}`}>
                          {l.status}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => {
                            setSelectedLeave(l);
                            setShowDetailsPanel(true);
                          }}
                          type="button"
                          className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500 hover:text-black font-bold px-2.5 py-1.5 rounded text-[10px] border border-yellow-500/20 transition-colors"
                        >
                          Review Request
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination bar */}
        <div className="bg-zinc-900/50 border-t border-zinc-800 p-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Rows per page:</span>
            <select 
              value={limit} 
              onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
              className="bg-zinc-950 border border-zinc-850 p-1.5 rounded-lg text-white text-xs outline-none"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
              <option value="100">100</option>
            </select>
          </div>

          <div className="flex items-center gap-4 text-zinc-400">
            <span>Page <b>{page}</b> of <b>{totalPages}</b></span>
            <div className="flex items-center gap-1.5">
              <button 
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                disabled={page === 1}
                className="p-1.5 bg-zinc-950 border border-zinc-850 rounded-lg text-white hover:bg-zinc-800 disabled:opacity-30 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                disabled={page === totalPages}
                className="p-1.5 bg-zinc-950 border border-zinc-850 rounded-lg text-white hover:bg-zinc-800 disabled:opacity-30 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Slide-out Detailed Review Panel */}
      {showDetailsPanel && selectedLeave && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-zinc-950 border-l border-zinc-800 w-full max-w-2xl h-screen overflow-y-auto p-4 sm:p-6 shadow-2xl flex flex-col justify-between relative">
            
            {/* Header */}
            <div>
              <button 
                onClick={() => {
                  setShowDetailsPanel(false);
                  setSelectedLeave(null);
                  setAdminRemarks('');
                }}
                className="absolute right-4 top-4 p-2 text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
              
              <h3 className="text-base sm:text-lg font-bold text-yellow-500 border-b border-zinc-850 pb-3 mb-4">
                Leave Request Review ({selectedLeave.leaveNumber || 'N/A'})
              </h3>

              <div className="space-y-6">
                {/* Employee Card */}
                <div className="flex items-center gap-4 bg-zinc-900/60 border border-zinc-850 p-4 rounded-xl">
                  <img 
                    src={selectedLeave.employeeProfilePhoto || selectedLeave.employeeId?.profileImage || '/images/hero-character.png'} 
                    alt="Profile" 
                    className="w-14 h-14 rounded-full object-cover border-2 border-yellow-500/40"
                  />
                  <div>
                    <h4 className="font-bold text-white text-base">
                      {selectedLeave.employeeName || `${selectedLeave.employeeId?.firstName} ${selectedLeave.employeeId?.lastName}`}
                    </h4>
                    <p className="text-xs text-yellow-500 font-semibold uppercase">{selectedLeave.employeeDesignation || selectedLeave.employeeId?.position || 'Employee'}</p>
                    <div className="text-[10px] text-zinc-400 space-y-0.5 mt-1">
                      <div>Dept: {selectedLeave.employeeDepartment || selectedLeave.employeeId?.department}</div>
                      <div>Email: {selectedLeave.employeeEmail || selectedLeave.employeeId?.email}</div>
                    </div>
                  </div>
                </div>

                {/* Details Section */}
                <div className="bg-zinc-900/20 border border-zinc-850 rounded-xl p-4 grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-zinc-500 block">Leave Category</span>
                    <span className="font-bold text-white text-sm">{selectedLeave.leaveCategory || selectedLeave.type}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Duration / Session</span>
                    <span className="font-bold text-white text-sm">
                      {selectedLeave.leaveDuration || 'Full Day'} {selectedLeave.session !== 'N/A' && `(${selectedLeave.session})`}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Period</span>
                    <span className="font-bold text-zinc-200">
                      {new Date(selectedLeave.startDate).toLocaleDateString()} to {new Date(selectedLeave.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Total Working Days</span>
                    <span className="font-black text-yellow-500 text-sm">{selectedLeave.totalDays || 1} day(s)</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Emergency Phone</span>
                    <span className="font-semibold text-zinc-200">{selectedLeave.emergencyContact || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Work Handover Colleague</span>
                    <span className="font-semibold text-zinc-200">{selectedLeave.workHandoverEmployee || 'N/A'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-zinc-500 block">Geolocation Verified Address</span>
                    <span className="font-semibold text-emerald-400">{selectedLeave.requestedLocation || 'Unknown'}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-zinc-500 block mb-1">Reason for Leave</span>
                    <p className="p-3 bg-zinc-900 rounded-xl leading-relaxed text-zinc-300 font-medium">
                      {selectedLeave.reason}
                    </p>
                  </div>
                </div>

                {/* Timeline display */}
                <div className="bg-zinc-900/30 border border-zinc-850 p-4 rounded-xl">
                  <h4 className="font-bold text-zinc-400 text-xs uppercase tracking-wider mb-3">Timeline History</h4>
                  <div className="relative pl-5 border-l border-zinc-800 space-y-4">
                    {selectedLeave.timeline && selectedLeave.timeline.map((step: any, idx: number) => (
                      <div key={idx} className="relative">
                        <span className="absolute -left-[29px] top-1.5 w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
                        <div className="text-[10px]">
                          <div className="font-bold text-zinc-200 flex justify-between">
                            <span>{step.title}</span>
                            <span className="text-zinc-500">{new Date(step.timestamp).toLocaleDateString()} {new Date(step.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                          </div>
                          <p className="text-zinc-400 mt-0.5">{step.action}</p>
                          <span className="text-zinc-500 font-semibold block mt-0.5">By: {step.user}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions Form */}
            <div className="pt-4 border-t border-zinc-850 mt-6 space-y-4 bg-zinc-950">
              {selectedLeave.status === 'Pending' ? (
                <>
                  <div>
                    <label className="text-xs font-bold text-zinc-400 uppercase block mb-1">Administrator Action Remarks</label>
                    <textarea
                      value={adminRemarks}
                      onChange={(e) => setAdminRemarks(e.target.value)}
                      placeholder="Specify evaluation remarks, rejection reasons, or notes..."
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-xs text-white h-20 focus:outline-none focus:border-yellow-500 outline-none"
                    ></textarea>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleLeaveAction(selectedLeave._id, 'Approved')}
                      disabled={actionLoading}
                      className="flex-1 bg-green-500 text-black font-bold py-3 rounded-xl hover:bg-green-600 transition disabled:opacity-40 text-xs"
                    >
                      {actionLoading ? 'Approving...' : 'Approve Request'}
                    </button>
                    <button
                      onClick={() => handleLeaveAction(selectedLeave._id, 'Rejected')}
                      disabled={actionLoading}
                      className="flex-1 bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold py-3 rounded-xl hover:bg-rose-500 hover:text-black transition disabled:opacity-40 text-xs"
                    >
                      {actionLoading ? 'Rejecting...' : 'Reject Request'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl text-center">
                  <span className="text-xs text-zinc-400 font-bold">This leave request has already been processed.</span>
                  <div className="text-[10px] text-zinc-500 mt-1">Status: <b>{selectedLeave.status}</b></div>
                </div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
