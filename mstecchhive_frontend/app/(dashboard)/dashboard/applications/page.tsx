'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useSocket } from '@/contexts/SocketContext';
import { jobApplicationService, type JobApplication } from '@/lib/services';
import { Eye, Mail, FileText, CheckCircle, XCircle, Clock, Search, Trash2, X, Download, AlertTriangle, Filter, ChevronRight, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/skeleton';
import { logger } from '@/utils/logger';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

export default function ApplicationsPage() {
  const { socket, isConnected } = useSocket();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [selectedJob, setSelectedJob] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filter !== 'all') params.status = filter;
      if (selectedJob !== 'all') params.job = selectedJob;
      if (searchQuery.trim()) params.search = searchQuery.trim();
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      params.limit = 1000;
      
      const response = await jobApplicationService.getApplications(params);
      if (response && typeof response === 'object' && 'data' in response) {
        setApplications(Array.isArray(response.data) ? response.data : []);
      } else {
        setApplications([]);
      }
    } catch (error: any) {
      logger.error('Error fetching applications:', error);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, [filter, selectedJob, searchQuery, dateFrom, dateTo]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  useEffect(() => {
    if (!socket || !isConnected) return;
    
    socket.emit('admin:join');

    const handleNewApplication = () => fetchApplications();
    const handleApplicationUpdated = () => fetchApplications();
    const handleApplicationDeleted = (data: { id: string }) => {
      setApplications(prev => prev.filter(app => app._id !== data.id));
    };

    socket.on('application:new', handleNewApplication);
    socket.on('application:updated', handleApplicationUpdated);
    socket.on('application:deleted', handleApplicationDeleted);

    return () => {
      socket.off('application:new', handleNewApplication);
      socket.off('application:updated', handleApplicationUpdated);
      socket.off('application:deleted', handleApplicationDeleted);
    };
  }, [socket, isConnected, fetchApplications]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this application?')) return;
    try {
      setDeletingId(id);
      await jobApplicationService.deleteApplication(id);
      setApplications(prev => prev.filter(app => app._id !== id));
    } catch (error: any) {
      alert('Failed to delete application');
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearAll = async () => {
    if (!showClearConfirm) {
      setShowClearConfirm(true);
      return;
    }
    try {
      setClearing(true);
      await jobApplicationService.clearAllApplications();
      setApplications([]);
      setShowClearConfirm(false);
    } catch (error: any) {
      alert('Failed to clear applications');
      setShowClearConfirm(false);
    } finally {
      setClearing(false);
    }
  };

  const handleExportCSV = async () => {
    if (applications.length === 0) return;
    try {
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Job Applications');
      worksheet.columns = [
        { header: 'Applicant Name', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Job Title', key: 'jobTitle', width: 30 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Applied Date', key: 'date', width: 20 },
      ];

      // Styling header
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF333333' } };

      applications.forEach((app, index) => {
        const job = typeof app.job === 'object' ? app.job : null;
        const row = worksheet.addRow({
          name: app.applicantName || '',
          email: app.applicantEmail || '',
          phone: app.applicantPhone || '',
          jobTitle: job?.title || '',
          status: app.status || '',
          date: app.createdAt ? new Date(app.createdAt).toLocaleString() : '',
        });

        // Alternating row colors
        if (index % 2 === 0) {
          row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
        }
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.setAttribute('download', `applications_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      alert('Failed to export CSV');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'hired': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'shortlisted': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'reviewing': return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      default: return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Candidates
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Monitor and manage incoming job applications
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 bg-zinc-800 text-white text-sm font-semibold rounded-lg hover:bg-zinc-700 transition-colors border border-zinc-700">
            <Download size={16} /> Export
          </button>
          <button onClick={handleClearAll} className="flex items-center gap-2 px-4 py-2 bg-red-500/10 text-red-500 text-sm font-semibold rounded-lg hover:bg-red-500/20 transition-colors">
            <Trash2 size={16} /> Clear All
          </button>
        </div>
      </div>

      {/* Filters Box */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-xl shadow-foreground/5 space-y-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <input
              type="text"
              placeholder="Filter by candidate name or contact info..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {(['all', 'pending', 'reviewing', 'shortlisted', 'rejected', 'hired'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border-2 whitespace-nowrap ${
                  filter === s ? 'bg-primary border-primary text-primary-foreground' : 'bg-background border-border text-muted-foreground hover:border-primary/30'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Applications List */}
      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div className="space-y-3">
                  <Skeleton className="h-8 w-64 rounded-xl" />
                  <Skeleton className="h-6 w-96 rounded-lg" />
                </div>
                <Skeleton className="h-10 w-32 rounded-full" />
              </div>
              <div className="flex gap-4">
                <Skeleton className="h-5 w-32 rounded-lg" />
                <Skeleton className="h-5 w-32 rounded-lg" />
              </div>
            </div>
          ))
        ) : applications.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-3xl border-dashed">
            <FileText className="w-16 h-16 text-muted-foreground/30 mx-auto mb-6" />
            <h3 className="text-2xl font-black text-foreground">No talent discovered yet</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mx-auto">Applications will appear here as soon as candidates apply to your job listings.</p>
          </div>
        ) : (
          applications.map((app) => {
            const job = typeof app.job === 'object' ? app.job : null;
            return (
              <div key={app._id} className="group bg-card border border-border rounded-3xl p-6 sm:p-8 hover:border-primary/40 transition-all duration-300 relative overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-primary/5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 md:gap-8">
                  <div className="flex-1 space-y-4">
                    <div className="flex items-center gap-4 flex-wrap">
                      <h3 className="text-2xl font-black text-foreground tracking-tight group-hover:text-primary transition-colors">
                        {app.applicantName}
                      </h3>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(app.status)}`}>
                        {app.status}
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground font-medium">
                      <div className="flex items-center gap-2">
                         <Mail size={14} className="text-primary" />
                         <span>{app.applicantEmail}</span>
                      </div>
                      {job && (
                        <div className="flex items-center gap-2">
                           <Briefcase size={14} className="text-primary" />
                           <span className="text-foreground font-bold">{job.title}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                         <Clock size={14} className="text-primary" />
                         <span>{new Date(app.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/dashboard/applications/${app._id}`}
                      className="flex items-center gap-2 px-6 py-4 bg-muted hover:bg-primary hover:text-primary-foreground rounded-2xl font-bold transition-all text-foreground"
                    >
                      View Dossier
                      <ChevronRight size={18} />
                    </Link>
                    <button
                      onClick={() => handleDelete(app._id)}
                      className="p-4 bg-red-500/5 hover:bg-red-500 text-red-500 hover:text-white rounded-2xl transition-all border border-red-500/10 shadow-sm"
                    >
                      <Trash2 size={22} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="bg-card border border-border rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full">
               <h3 className="text-2xl font-black text-foreground mb-4">Clear All Applications?</h3>
               <p className="text-muted-foreground mb-8">This action is irreversible. You will lose all current candidate data and dossier history.</p>
               <div className="flex gap-4">
                 <Button variant="outline" className="flex-1 rounded-xl font-bold h-12" onClick={() => setShowClearConfirm(false)}>Cancel</Button>
                 <Button variant="danger" className="flex-1 rounded-xl font-bold h-12" onClick={handleClearAll} disabled={clearing}>{clearing ? 'Clearing...' : 'Confirm Destruction'}</Button>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// cache bust
