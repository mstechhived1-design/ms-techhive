'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useSocket } from '@/contexts/SocketContext';
import { contactService, type ContactSubmission } from '@/lib/services';
import { 
  Eye, 
  Mail, 
  CheckCircle, 
  Trash2, 
  Download, 
  Search, 
  X,
  Filter,
  MoreVertical,
  ChevronRight,
  MessageSquare,
  Building,
  ChevronLeft,
  Calendar
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/skeleton';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

export default function ContactPage() {
  const { socket } = useSocket();
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [exporting, setExporting] = useState(false);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const limit = 10;

  const fetchSubmissions = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params: any = { 
        page, 
        limit 
      };
      if (filter !== 'all') params.status = filter;
      
      const response = await contactService.getSubmissions(params);
      setSubmissions(response?.data || []);
      setTotalPages(Number(response?.pages) || 1);
      setTotalResults(Number(response?.total) || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error fetching submissions:', error);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchSubmissions(1);
  }, [fetchSubmissions]);

  useEffect(() => {
    if (!socket) return;

    const handleNewContact = () => fetchSubmissions(currentPage);
    const handleContactUpdated = () => fetchSubmissions(currentPage);
    const handleContactDeleted = () => fetchSubmissions(currentPage);

    socket.on('contact:new', handleNewContact);
    socket.on('contact:updated', handleContactUpdated);
    socket.on('contact:deleted', handleContactDeleted);

    return () => {
      socket.off('contact:new', handleNewContact);
      socket.off('contact:updated', handleContactUpdated);
      socket.off('contact:deleted', handleContactDeleted);
    };
  }, [socket, currentPage, fetchSubmissions]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this submission?')) return;

    try {
      await contactService.deleteSubmission(id);
      fetchSubmissions(submissions.length === 1 && currentPage > 1 ? currentPage - 1 : currentPage);
    } catch (error) {
      console.error('Error deleting submission:', error);
      alert('Failed to delete submission');
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      // Fetch all for export or just current view? User usually wants all.
      const response = await contactService.getSubmissions({ limit: 1000 });
      const allSubmissions = response.data || [];
      
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Contact Submissions');

      worksheet.columns = [
        { header: 'Date', key: 'date', width: 20 },
        { header: 'Name', key: 'name', width: 25 },
        { header: 'Email', key: 'email', width: 30 },
        { header: 'Phone', key: 'phone', width: 15 },
        { header: 'Company', key: 'company', width: 20 },
        { header: 'Subject', key: 'subject', width: 30 },
        { header: 'Message', key: 'message', width: 50 },
        { header: 'Status', key: 'status', width: 15 },
      ];

      // Styling header
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF333333' } };

      allSubmissions.forEach((sub, index) => {
        const row = worksheet.addRow({
          date: new Date(sub.createdAt).toLocaleString(),
          name: sub.name,
          email: sub.email,
          phone: sub.phone || 'N/A',
          company: sub.company || 'N/A',
          subject: sub.subject,
          message: sub.message,
          status: sub.status,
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
      link.setAttribute('download', `contact_submissions_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error exporting XLSX:', error);
      alert('Failed to export XLSX');
    } finally {
      setExporting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'read': return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'replied': return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'archived': return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const PageButton = ({ page, active = false }: { page: number, active?: boolean }) => (
    <button
      onClick={() => fetchSubmissions(page)}
      className={`w-10 h-10 rounded-xl font-bold transition-all border-2 ${
        active 
          ? 'bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20' 
          : 'bg-background border-border text-muted-foreground hover:border-primary/30 hover:text-foreground'
      }`}
    >
      {page}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Inquiries
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage your customer interactions and leads
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 disabled:opacity-50 transition-colors"
          >
            <Download size={16} />
            <span>{exporting ? 'Exporting...' : 'Export'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="bg-card border border-border rounded-3xl p-6 shadow-xl shadow-foreground/5 space-y-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
            <input
              type="text"
              placeholder="Filter by name, email or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 lg:pb-0 no-scrollbar">
            {(['all', 'new', 'read', 'replied', 'archived'] as const).map((s) => (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border-2 whitespace-nowrap ${
                  filter === s
                    ? 'bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20'
                    : 'bg-background border-border text-muted-foreground hover:border-primary/30 hover:text-foreground'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* List Layout */}
      <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xl shadow-foreground/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-muted/30 border-b border-border">
                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-muted-foreground">Inquirer</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-muted-foreground">Subject</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-muted-foreground">Status</th>
                <th className="px-6 py-4 text-xs font-black uppercase tracking-widest text-muted-foreground text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-6 py-6"><Skeleton className="h-12 w-48 rounded-lg" /></td>
                    <td className="px-6 py-6"><Skeleton className="h-6 w-64 rounded-lg" /></td>
                    <td className="px-6 py-6"><Skeleton className="h-8 w-24 rounded-full" /></td>
                    <td className="px-6 py-6"><div className="flex justify-end gap-2"><Skeleton className="h-10 w-10 rounded-lg" /><Skeleton className="h-10 w-10 rounded-lg" /></div></td>
                  </tr>
                ))
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center">
                    <MessageSquare className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                    <p className="text-xl font-bold text-foreground">No inquiries found</p>
                    <p className="text-muted-foreground">New messages will appear here as they arrive.</p>
                  </td>
                </tr>
              ) : (
                submissions.map((sub) => (
                  <tr key={sub._id} className="group hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                          {sub.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{sub.name}</p>
                          <p className="text-xs text-muted-foreground font-medium">{sub.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="max-w-md">
                        <p className="font-bold text-foreground line-clamp-1">{sub.subject}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(sub.status)}`}>
                        {sub.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/dashboard/contact/${sub._id}`}
                          className="p-2.5 bg-background border border-border hover:border-primary/50 text-muted-foreground hover:text-primary rounded-xl transition-all shadow-sm"
                          title="View Details"
                        >
                          <ChevronRight size={18} />
                        </Link>
                        <button
                          onClick={() => handleDelete(sub._id)}
                          className="p-2.5 bg-background border border-border hover:border-red-500/50 text-muted-foreground hover:text-red-500 rounded-xl transition-all shadow-sm"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Improved Pagination */}
        {!loading && totalPages > 1 && (
          <div className="bg-muted/10 px-6 py-6 border-t border-border flex items-center justify-between">
            <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest">
              Page {currentPage} of {totalPages} <span className="mx-2 opacity-30">•</span> {totalResults} total
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => fetchSubmissions(currentPage - 1)}
                disabled={currentPage === 1}
                className="w-10 h-10 rounded-xl border-2 border-border flex items-center justify-center text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={20} />
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                .map((p, i, arr) => (
                  <React.Fragment key={p}>
                    {i > 0 && arr[i-1] !== p - 1 && <span className="text-muted-foreground">...</span>}
                    <PageButton page={p} active={currentPage === p} />
                  </React.Fragment>
                ))}

              <button
                onClick={() => fetchSubmissions(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="w-10 h-10 rounded-xl border-2 border-border flex items-center justify-center text-muted-foreground hover:border-primary/30 hover:text-foreground transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// cache bust
