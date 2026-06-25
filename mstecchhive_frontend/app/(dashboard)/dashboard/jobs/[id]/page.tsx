'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobService, type Job } from '@/lib/services';
import { 
  ArrowLeft, 
  MapPin, 
  Briefcase, 
  Clock, 
  Users, 
  Eye, 
  Edit, 
  Trash2,
  Calendar,
  Building,
  DollarSign
} from 'lucide-react';
import Link from 'next/link';

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchJob = async () => {
      try {
        setLoading(true);
        const response = await jobService.getJob(id);
        const jobData = response.data as Job;
        
        if (!jobData) {
          setError('Job not found');
          return;
        }
        
        setJob(jobData);
      } catch (err: any) {
        console.error('Error fetching job:', err);
        setError(err?.response?.data?.error || err?.message || 'Failed to load job');
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [id]);

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) {
      return;
    }

    try {
      await jobService.deleteJob(id);
      router.push('/dashboard/jobs');
    } catch (error: any) {
      console.error('Error deleting job:', error);
      alert(error.response?.data?.error || 'Failed to delete job');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'closed':
        return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'draft':
        return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-muted-foreground text-lg animate-pulse">Loading job details...</div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <div className="bg-red-500/10 border-2 border-red-500/20 rounded-3xl p-12 text-center">
          <p className="text-red-500 text-xl font-bold mb-6">{error || 'Job not found'}</p>
          <Link
            href="/dashboard/jobs"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-xl font-bold hover:bg-primary/90 transition-all"
          >
            <ArrowLeft size={18} />
            Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-12">
      {/* Navigation */}
      <div className="mb-8">
        <Link
          href="/dashboard/jobs"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors group"
        >
          <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
          Back to Jobs
        </Link>
        
        <div className="flex items-start justify-between flex-wrap gap-6 bg-card border border-border rounded-3xl p-8 shadow-xl shadow-foreground/5">
          <div className="flex-1 min-w-[300px]">
            <div className="flex items-center gap-3 mb-3">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter text-foreground">
                {job.title}
              </h1>
              <span className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border ${getStatusColor(job.status)}`}>
                {job.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-6 text-muted-foreground">
              <div className="flex items-center gap-2">
                <Building className="w-4 h-4 text-primary" />
                <span className="font-medium text-foreground">{job.department}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                <span className="font-medium text-foreground">{job.location}</span>
              </div>
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-primary" />
                <span className="font-medium text-foreground">{job.type}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/dashboard/jobs/${id}/edit`}
              className="px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-bold transition-all flex items-center gap-2 border border-border"
            >
              <Edit size={18} />
              Edit Job
            </Link>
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
          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-card border border-border rounded-2xl p-6 text-center shadow-lg shadow-foreground/5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3 border border-primary/20 text-primary">
                <Users size={20} />
              </div>
              <p className="text-2xl font-black text-foreground">{job.applicationsCount}</p>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Applications</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 text-center shadow-lg shadow-foreground/5">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center mx-auto mb-3 border border-blue-500/20 text-blue-500">
                <Eye size={20} />
              </div>
              <p className="text-2xl font-black text-foreground">{job.views}</p>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Job Views</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 text-center shadow-lg shadow-foreground/5">
              <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center mx-auto mb-3 border border-green-500/20 text-green-500">
                <DollarSign size={20} />
              </div>
              <p className="text-2xl font-black text-foreground">
                {job.salary?.min ? `${job.salary.min / 1000}k` : 'N/A'} - {job.salary?.max ? `${job.salary.max / 1000}k` : 'N/A'}
              </p>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Salary ({job.salary?.currency || 'INR'})</p>
            </div>
            <div className="bg-card border border-border rounded-2xl p-6 text-center shadow-lg shadow-foreground/5">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center mx-auto mb-3 border border-orange-500/20 text-orange-500">
                <Calendar size={20} />
              </div>
              <p className="text-base font-black text-foreground">
                {job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : 'No Limit'}
              </p>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">Deadline</p>
            </div>
          </div>

            {/* Responsibilities */}
            <div className="bg-card border border-border rounded-3xl p-8 md:p-10 shadow-xl shadow-foreground/5 mb-8">
              <h2 className="text-2xl font-black text-foreground mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-primary rounded-full" />
                Key Responsibilities
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {job.responsibilities && job.responsibilities.length > 0 ? (
                  job.responsibilities.map((resp, index) => (
                    <div key={index} className="flex gap-4 p-4 bg-muted/30 rounded-2xl border border-border/50 group hover:border-primary/30 transition-all">
                      <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 border border-primary/20 text-primary font-bold text-xs">
                        {index + 1}
                      </div>
                      <span className="text-muted-foreground group-hover:text-foreground transition-colors">{resp}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-muted-foreground italic col-span-2">No specific responsibilities listed for this role.</p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="bg-card border border-border rounded-3xl p-8 md:p-10 shadow-xl shadow-foreground/5 mb-8">
              <h2 className="text-2xl font-black text-foreground mb-6 flex items-center gap-3">
                <div className="w-2 h-8 bg-primary rounded-full" />
                Job Description
              </h2>
              <div className="text-muted-foreground leading-relaxed prose prose-invert max-w-none whitespace-pre-wrap">
                {job.description}
              </div>
            </div>

          {/* Requirements */}
          <div className="bg-card border border-border rounded-3xl p-8 md:p-10 shadow-xl shadow-foreground/5">
            <h2 className="text-2xl font-black text-foreground mb-6 flex items-center gap-3">
              <div className="w-2 h-8 bg-primary rounded-full" />
              Key Requirements
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {job.requirements.map((req, index) => (
                <div key={index} className="flex gap-4 p-4 bg-muted/30 rounded-2xl border border-border/50 group hover:border-primary/30 transition-all">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5 border border-primary/20 text-primary font-bold text-xs">
                    {index + 1}
                  </div>
                  <span className="text-muted-foreground group-hover:text-foreground transition-colors">{req}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Post Details */}
          <div className="bg-card border border-border rounded-3xl p-8 shadow-xl shadow-foreground/5">
            <h3 className="text-xl font-bold text-foreground mb-6">Posting Details</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between py-3 border-b border-border/50">
                <span className="text-muted-foreground font-medium">Job ID</span>
                <span className="text-foreground font-black tracking-tighter uppercase text-xs">...{id.slice(-8)}</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-border/50">
                <span className="text-muted-foreground font-medium">Posted Date</span>
                <span className="text-foreground font-bold">{new Date(job.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-border/50">
                <span className="text-muted-foreground font-medium">Status</span>
                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter border ${getStatusColor(job.status)}`}>
                  {job.status}
                </span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-muted-foreground font-medium">Applied Count</span>
                <span className="text-primary font-black text-lg">{job.applicationsCount}</span>
              </div>
            </div>
            
            <div className="mt-8">
              <Link
                href="/dashboard/applications"
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 bg-primary/10 hover:bg-primary text-primary hover:text-primary-foreground rounded-2xl font-bold transition-all border border-primary/20"
              >
                View Applications
                <ArrowLeft className="rotate-180" size={18} />
              </Link>
            </div>
          </div>

          {/* Tips */}
          <div className="bg-primary/5 border border-primary/20 rounded-3xl p-8">
            <h3 className="text-lg font-bold text-primary mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Quick Tip
            </h3>
            <p className="text-sm text-foreground/70 leading-relaxed">
              Active job postings get 3x more visibility. Keep your job status set to <strong>Active</strong> to receive new applications from candidates.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// cache bust
