'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { contactService, type ContactSubmission } from '@/lib/services';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  User, 
  Building, 
  Calendar, 
  MessageSquare, 
  Trash2, 
  CheckCircle, 
  Archive, 
  Reply,
  Clock,
  Briefcase,
  Eye
} from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';

export default function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  
  const [submission, setSubmission] = useState<ContactSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchSubmission = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await contactService.getSubmission(id);
        
        if (!data) {
          setError('Submission not found');
          return;
        }
        
        setSubmission(data);
      } catch (err: any) {
        console.error('Error fetching submission:', err);
        setError(err?.response?.data?.error || err?.message || 'Failed to load submission');
      } finally {
        setLoading(false);
      }
    };

    fetchSubmission();
  }, [id]);

  const handleStatusUpdate = async (newStatus: ContactSubmission['status']) => {
    if (!submission || updating) return;

    try {
      setUpdating(true);
      const updated = await contactService.updateSubmission(id, { status: newStatus });
      setSubmission(updated as ContactSubmission);
    } catch (err: any) {
      console.error('Error updating submission:', err);
      alert(err?.response?.data?.error || 'Failed to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this submission?')) return;

    try {
      await contactService.deleteSubmission(id);
      router.push('/dashboard/contact');
    } catch (err: any) {
      console.error('Error deleting submission:', err);
      alert(err?.response?.data?.error || 'Failed to delete submission');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'new':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'read':
        return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
      case 'replied':
        return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
      case 'archived':
        return 'bg-gray-500/10 text-gray-500 border-gray-500/20';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground animate-pulse">Loading submission details...</div>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <div className="bg-red-500/10 border-2 border-red-500/20 rounded-3xl p-12 text-center">
          <p className="text-red-500 text-xl font-bold mb-6">{error || 'Submission not found'}</p>
          <Link
            href="/dashboard/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-all"
          >
            <ArrowLeft size={18} />
            Back to Submissions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12">
      {/* Navigation */}
      <div className="mb-8">
        <Link
          href="/dashboard/contact"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          Back to Submissions
        </Link>
        
        <div className="flex items-start justify-between flex-wrap gap-6 bg-card border border-border rounded-3xl p-8 shadow-xl shadow-foreground/5">
          <div className="flex-1 min-w-[300px]">
            <div className="flex items-center gap-3 mb-3">
              <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground">
                {submission.name}
              </h1>
              <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border ${getStatusColor(submission.status)}`}>
                {submission.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" />
                <a href={`mailto:${submission.email}`} className="font-medium text-foreground hover:underline">{submission.email}</a>
              </div>
              {submission.phone && (
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-primary" />
                  <span className="font-medium text-foreground">{submission.phone}</span>
                </div>
              )}
              {submission.company && (
                <div className="flex items-center gap-2">
                  <Building className="w-4 h-4 text-primary" />
                  <span className="font-medium text-foreground">{submission.company}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDelete}
              className="px-6 py-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl font-bold transition-all flex items-center gap-2 border border-red-500/20"
            >
              <Trash2 size={18} />
              Delete
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Message Content */}
          <div className="bg-card border border-border rounded-3xl p-8 md:p-10 shadow-xl shadow-foreground/5">
            <h2 className="text-2xl font-black text-foreground mb-2 flex items-center gap-3">
              <div className="w-2 h-8 bg-primary rounded-full" />
              {submission.subject}
            </h2>
            <p className="text-sm text-muted-foreground mb-8">
              Received on {new Date(submission.createdAt).toLocaleString()}
            </p>
            <div className="text-muted-foreground leading-relaxed whitespace-pre-wrap p-6 bg-muted/30 rounded-2xl border border-border/50">
              {submission.message}
            </div>
          </div>

          {/* Action History */}
          <div className="bg-card border border-border rounded-3xl p-8 md:p-10 shadow-xl shadow-foreground/5">
            <h2 className="text-2xl font-black text-foreground mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-primary rounded-full" />
              Response Status
            </h2>
            <div className="space-y-6">
              {submission.status === 'replied' ? (
                <div className="flex gap-4 p-6 bg-green-500/5 rounded-2xl border border-green-500/20">
                  <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center text-green-500 shrink-0">
                    <CheckCircle size={24} />
                  </div>
                  <div>
                    <p className="font-bold text-foreground">Marked as Replied</p>
                    <p className="text-sm text-muted-foreground">
                      This submission was marked as replied 
                      {submission.repliedAt && ` on ${new Date(submission.repliedAt).toLocaleDateString()}`}
                      {submission.repliedBy && typeof submission.repliedBy === 'object' && ` by ${submission.repliedBy.name}`}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex gap-4 p-6 bg-yellow-500/5 rounded-2xl border border-yellow-500/20">
                  <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center text-yellow-500 shrink-0">
                    <Clock size={24} />
                  </div>
                  <div>
                    <p className="font-bold text-foreground">Pending Response</p>
                    <p className="text-sm text-muted-foreground">This message has not been marked as replied yet.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar - Quick Actions */}
        <div className="space-y-8">
          <div className="bg-card border border-border rounded-3xl p-8 shadow-xl shadow-foreground/5">
            <h3 className="text-xl font-bold text-foreground mb-6">Update Status</h3>
            <div className="space-y-3">
              <button
                onClick={() => handleStatusUpdate('read')}
                disabled={updating || submission.status === 'read'}
                className="w-full flex items-center justify-between px-5 py-4 bg-blue-500/10 hover:bg-blue-500/20 text-blue-500 rounded-xl font-bold transition-all border border-blue-500/20 disabled:opacity-50"
              >
                <span>Mark as Read</span>
                <Eye size={18} />
              </button>
              <button
                onClick={() => handleStatusUpdate('replied')}
                disabled={updating || submission.status === 'replied'}
                className="w-full flex items-center justify-between px-5 py-4 bg-purple-500/10 hover:bg-purple-500/20 text-purple-500 rounded-xl font-bold transition-all border border-purple-500/20 disabled:opacity-50"
              >
                <span>Mark as Replied</span>
                <CheckCircle size={18} />
              </button>
              <button
                onClick={() => handleStatusUpdate('archived')}
                disabled={updating || submission.status === 'archived'}
                className="w-full flex items-center justify-between px-5 py-4 bg-gray-500/10 hover:bg-gray-500/20 text-gray-500 rounded-xl font-bold transition-all border border-gray-500/20 disabled:opacity-50"
              >
                <span>Archive Message</span>
                <Archive size={18} />
              </button>
            </div>
            
            <div className="mt-8 pt-8 border-t border-border/50">
              <a
                href={`mailto:${submission.email}?subject=RE: ${submission.subject}`}
                className="w-full inline-flex items-center justify-center gap-3 px-6 py-4 bg-primary text-primary-foreground rounded-2xl font-bold transition-all shadow-lg shadow-primary/20"
              >
                <Reply size={20} />
                Reply via Email
              </a>
            </div>
          </div>

          <div className="bg-muted/30 border border-border rounded-3xl p-8">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Submission Details
            </h3>
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Source</span>
                <span className="text-foreground font-medium">Contact Form</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">ID</span>
                <span className="text-foreground font-black tracking-tighter uppercase text-[10px]">...{id.slice(-8)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// cache bust
