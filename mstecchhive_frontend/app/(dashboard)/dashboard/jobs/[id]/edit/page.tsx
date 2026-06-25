'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobService, type Job } from '@/lib/services';
import { ArrowLeft, Save, Plus, X, Loader2, ListChecks, Target, Info, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { Skeleton } from '@/components/ui/skeleton';

export default function EditJobPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    type: 'Full-time' as any,
    description: '',
    requirements: [''],
    responsibilities: [''],
    salary: { min: '', max: '', currency: 'INR' },
    status: 'active' as any,
    applicationDeadline: '',
  });

  useEffect(() => {
    if (!id) return;

    const fetchJob = async () => {
      try {
        setLoading(true);
        const response = await jobService.getJob(id);
        const jobData = response.data as Job;
        
        if (jobData) {
          setFormData({
            title: jobData.title || '',
            department: jobData.department || '',
            location: jobData.location || '',
            type: (jobData.type as any) || 'Full-time',
            description: jobData.description || '',
            requirements: Array.isArray(jobData.requirements) && jobData.requirements.length > 0 ? jobData.requirements : [''],
            responsibilities: Array.isArray(jobData.responsibilities) && jobData.responsibilities.length > 0 ? jobData.responsibilities : [''],
            salary: {
              min: jobData.salary?.min?.toString() || '',
              max: jobData.salary?.max?.toString() || '',
              currency: jobData.salary?.currency || 'INR',
            },
            status: jobData.status || 'active',
            applicationDeadline: jobData.applicationDeadline ? new Date(jobData.applicationDeadline as string).toISOString().split('T')[0] : '',
          });
        }
      } catch (err: any) {
        console.error('Error fetching job:', err);
        setError('Failed to load job data');
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const data = {
        ...formData,
        requirements: formData.requirements.filter((r) => r.trim() !== ''),
        responsibilities: formData.responsibilities.filter((r) => r.trim() !== ''),
        salary: {
          min: formData.salary.min ? Number(formData.salary.min) : undefined,
          max: formData.salary.max ? Number(formData.salary.max) : undefined,
          currency: formData.salary.currency,
        },
        applicationDeadline: formData.applicationDeadline || undefined,
      };

      await jobService.updateJob(id, data);
      router.push(`/dashboard/jobs/${id}`);
    } catch (err: any) {
      console.error('Error updating job:', err);
      setError(err.response?.data?.error || 'Failed to update job');
    } finally {
      setSaving(false);
    }
  };

  const addArrayItem = (field: 'requirements' | 'responsibilities') => {
    setFormData({
      ...formData,
      [field]: [...formData[field], ''],
    });
  };

  const updateArrayItem = (field: 'requirements' | 'responsibilities', index: number, value: string) => {
    const newList = [...formData[field]];
    newList[index] = value;
    setFormData({ ...formData, [field]: newList });
  };

  const removeArrayItem = (field: 'requirements' | 'responsibilities', index: number) => {
    setFormData({
      ...formData,
      [field]: formData[field].filter((_, i) => i !== index),
    });
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-8 p-8">
        <Skeleton className="h-8 w-48 mb-8" />
        <div className="bg-card border border-border rounded-3xl p-12 space-y-10 shadow-2xl shadow-foreground/5">
          <div className="space-y-4">
            <Skeleton className="h-12 w-64 rounded-xl" />
            <Skeleton className="h-6 w-96 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-14 w-full rounded-2xl" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <Link
        href={`/dashboard/jobs/${id}`}
        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-8 transition-colors group"
      >
        <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
        Back to Job Detail
      </Link>

      <div className="bg-card border border-border rounded-3xl p-8 md:p-12 shadow-2xl shadow-foreground/5">
        <div className="flex items-center gap-4 mb-3">
          <div className="p-3 bg-primary/10 rounded-2xl border border-primary/20">
             <Briefcase className="text-primary w-8 h-8" />
          </div>
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-tighter text-foreground">
              Modify Listing
            </h1>
            <p className="text-muted-foreground font-medium">Update the parameters of your existing posting</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 rounded-2xl mb-12 flex items-center gap-3">
            <X className="shrink-0" size={20} />
            <span className="font-bold">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-12 mt-12">
          {/* Core Details */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Info size={20} className="text-primary" />
              Core Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Job Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Department *</label>
                <input
                  type="text"
                  required
                  value={formData.department}
                  onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Location *</label>
                <input
                  type="text"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Employment Type *</label>
                <select
                  required
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium appearance-none cursor-pointer"
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Visibility Status *</label>
                <select
                  required
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium appearance-none cursor-pointer"
                >
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-xs font-black text-muted-foreground uppercase tracking-widest px-1">Application Deadline</label>
                <input
                  type="date"
                  value={formData.applicationDeadline}
                  onChange={(e) => setFormData({ ...formData, applicationDeadline: e.target.value })}
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-4">
             <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Target size={20} className="text-primary" />
              The Mission (Description)
            </h2>
            <textarea
              required
              rows={8}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none font-medium leading-relaxed"
            />
          </div>

          {/* Responsibilities */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <Briefcase className="text-primary" size={20} />
              Key Responsibilities
            </h2>
            <div className="space-y-3">
              {formData.responsibilities.map((resp, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={resp}
                    onChange={(e) => updateArrayItem('responsibilities', index, e.target.value)}
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.responsibilities.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('responsibilities', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('responsibilities')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Responsibility
              </button>
            </div>
          </div>

          {/* Requirements */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <ListChecks className="text-primary" size={20} />
              Experience & Skills
            </h2>
            <div className="space-y-3">
              {formData.requirements.map((req, index) => (
                <div key={index} className="flex gap-3 group">
                  <input
                    type="text"
                    value={req}
                    onChange={(e) => updateArrayItem('requirements', index, e.target.value)}
                    className="flex-1 px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-medium"
                  />
                  {formData.requirements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeArrayItem('requirements', index)}
                      className="p-4 text-red-500 hover:bg-red-500/10 rounded-2xl transition-all border-2 border-transparent hover:border-red-500/20"
                    >
                      <X size={20} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={() => addArrayItem('requirements')}
                className="flex items-center gap-2 px-6 py-3 text-primary hover:bg-primary/5 rounded-2xl transition-all border-2 border-dashed border-primary/20 hover:border-primary/40 font-bold text-sm uppercase tracking-widest"
              >
                <Plus size={18} />
                Add Requirement
              </button>
            </div>
          </div>

          {/* Compensation */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2 text-foreground/80">
              <div className="w-2 h-6 bg-primary rounded-full" />
              Compensation Structure
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-foreground">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Floor Salary</label>
                <input
                  type="number"
                  value={formData.salary.min}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, min: e.target.value },
                    })
                  }
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Ceiling Salary</label>
                <input
                  type="number"
                  value={formData.salary.max}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, max: e.target.value },
                    })
                  }
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] px-1">Currency</label>
                <select
                  value={formData.salary.currency}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      salary: { ...formData.salary, currency: e.target.value },
                    })
                  }
                  className="w-full px-5 py-4 bg-background border-2 border-border rounded-2xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all font-bold appearance-none cursor-pointer"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-12">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 md:flex-none flex items-center justify-center gap-3 px-10 py-5 bg-primary hover:bg-primary/90 text-primary-foreground rounded-2xl font-black text-sm uppercase tracking-widest transition-all duration-300 disabled:opacity-50 shadow-2xl shadow-primary/20"
            >
              {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              {saving ? 'Synchronizing...' : 'Commit Changes'}
            </button>
            <Link
              href={`/dashboard/jobs/${id}`}
              className="flex-1 md:flex-none flex items-center justify-center px-10 py-5 bg-muted hover:bg-background text-foreground rounded-2xl font-bold transition-all border-2 border-transparent hover:border-border"
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

// cache bust
