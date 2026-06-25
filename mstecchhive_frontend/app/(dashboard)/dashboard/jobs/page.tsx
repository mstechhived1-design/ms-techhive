'use client';

import React, { useEffect, useState } from 'react';
import { useSocket } from '@/contexts/SocketContext';
import { jobService, type Job } from '@/lib/services';
import { Plus, Edit, Trash2, Eye, Briefcase, MapPin, Users, Calendar } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/Button';

export default function JobsPage() {
  const { socket } = useSocket();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'closed' | 'draft'>('all');

  useEffect(() => {
    fetchJobs();
  }, [filter]);

  useEffect(() => {
    if (!socket) return;

    const handleJobCreated = (job: Job) => setJobs((prev) => [job, ...prev]);
    const handleJobUpdated = (job: Job) => setJobs((prev) => prev.map((j) => (j._id === job._id ? job : j)));
    const handleJobDeleted = ({ id }: { id: string }) => setJobs((prev) => prev.filter((j) => j._id !== id));

    socket.on('job:created', handleJobCreated);
    socket.on('job:updated', handleJobUpdated);
    socket.on('job:deleted', handleJobDeleted);

    return () => {
      socket.off('job:created', handleJobCreated);
      socket.off('job:updated', handleJobUpdated);
      socket.off('job:deleted', handleJobDeleted);
    };
  }, [socket]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const params = filter !== 'all' ? { status: filter } : {};
      const response = await jobService.getJobs(params);
      setJobs(response.data || []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job?')) return;
    try {
      await jobService.deleteJob(id);
      setJobs((prev) => prev.filter((job) => job._id !== id));
    } catch (error) {
      console.error('Error deleting job:', error);
      alert('Failed to delete job');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-500 border-green-500/20';
      case 'closed': return 'bg-red-500/10 text-red-500 border-red-500/20';
      case 'draft': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-yellow-500 flex items-center gap-2">
            Opportunity Board
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage your corporate career listings and candidate pool
          </p>
        </div>
        <Link 
          href="/dashboard/jobs/new"
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 text-black text-sm font-semibold rounded-lg hover:bg-yellow-400 transition-colors"
        >
          <Plus size={16} />
          <span>Post New Job</span>
        </Link>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-3xl p-4 shadow-xl shadow-foreground/5 overflow-x-auto no-scrollbar">
        <div className="flex gap-2">
          {(['all', 'active', 'closed', 'draft'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border-2 whitespace-nowrap ${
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

      {/* Jobs Component */}
      <div className="space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-card border border-border rounded-3xl p-8 space-y-6">
              <div className="flex justify-between items-start">
                <div className="space-y-3">
                  <Skeleton className="h-10 w-64 rounded-xl" />
                  <Skeleton className="h-6 w-96 rounded-lg" />
                </div>
                <Skeleton className="h-10 w-32 rounded-full" />
              </div>
              <div className="flex gap-4">
                <Skeleton className="h-6 w-24 rounded-lg" />
                <Skeleton className="h-6 w-24 rounded-lg" />
              </div>
            </div>
          ))
        ) : jobs.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-3xl border-dashed">
            <Briefcase className="w-16 min-h-16 text-muted-foreground/30 mx-auto mb-6" />
            <h3 className="text-2xl font-black text-foreground">No active listings</h3>
            <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
              Start by creating your first job posting to attract world-class talent to your team.
            </p>
            <Link href="/dashboard/jobs/new" className="inline-block mt-8">
              <Button variant="outline" className="rounded-xl border-2 font-bold px-8">Create Posting</Button>
            </Link>
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job._id}
              className="group bg-card border border-border rounded-3xl p-8 hover:border-primary/40 transition-all duration-300 relative overflow-hidden shadow-sm hover:shadow-2xl hover:shadow-primary/5"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                <div className="flex-1 space-y-4">
                  <div className="flex items-center gap-4 flex-wrap">
                    <h3 className="text-2xl font-black text-foreground tracking-tight group-hover:text-primary transition-colors">
                      {job.title}
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${getStatusColor(job.status)}`}>
                      {job.status}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground font-medium">
                    <div className="flex items-center gap-2">
                       <Briefcase size={14} className="text-primary" />
                       <span>{job.department}</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <MapPin size={14} className="text-primary" />
                       <span>{job.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <Users size={14} className="text-primary" />
                       <span>{job.applicationsCount} Applications</span>
                    </div>
                  </div>

                  <p className="text-muted-foreground line-clamp-2 leading-relaxed max-w-3xl font-medium">
                    {job.description}
                  </p>
                </div>
                
                <div className="flex items-center gap-3">
                  <Link
                    href={`/dashboard/jobs/${job._id}`}
                    className="p-4 bg-muted hover:bg-primary hover:text-primary-foreground rounded-2xl transition-all border border-transparent shadow-sm"
                    title="Analytics"
                  >
                    <Eye size={22} />
                  </Link>
                  <Link
                    href={`/dashboard/jobs/${job._id}/edit`}
                    className="p-4 bg-muted hover:bg-foreground hover:text-background rounded-2xl transition-all border border-transparent shadow-sm"
                    title="Modify"
                  >
                    <Edit size={22} />
                  </Link>
                  <button
                    onClick={() => handleDelete(job._id)}
                    className="p-4 bg-red-500/5 hover:bg-red-500 text-red-500 hover:text-white rounded-2xl transition-all border border-red-500/10 shadow-sm"
                    title="Remove"
                  >
                    <Trash2 size={22} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// cache bust
