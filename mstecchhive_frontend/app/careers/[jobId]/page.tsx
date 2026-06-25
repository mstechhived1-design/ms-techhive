'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobService, type Job } from '@/lib/services';
import { Monitor, MapPin, Calendar, DollarSign, Users, CheckCircle, Hourglass, Briefcase, ArrowRight, X } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useLanguage();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params.jobId) {
      fetchJob(params.jobId as string);
    }
  }, [params.jobId]);

  const fetchJob = async (id: string) => {
    try {
      setLoading(true);
      const response = await jobService.getJob(id);
      setJob(response.data || null);
    } catch (error: any) {
      console.error('Error fetching job:', error);
      setJob(null);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">{t('loadingJobDetails')}</div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">{t('jobNotFound')}</p>
          <Link
            href="/careers"
            className="text-primary hover:underline"
          >
            {t('backToCareers')}
          </Link>
        </div>
      </div>
    );
  }

  const postedDate = new Date(job.createdAt).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const deadlineDate = job.applicationDeadline
    ? new Date(job.applicationDeadline).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : null;

  return (
    <div className="min-h-screen bg-background">
      {/* Header Section - Dark Theme */}
      <div className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <Link
            href="/careers"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
          >
            <X size={18} />
            {t('backToCareers')}
          </Link>

          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter text-foreground mb-4 sm:mb-6">
            {job.title}
          </h1>

          {/* Key Details Bar */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:gap-6 mb-4 sm:mb-6">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Monitor size={18} />
              <span className="font-medium">{job.department}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin size={18} />
              <span className="font-medium">{job.location}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar size={18} />
              <span className="font-medium">{postedDate}</span>
            </div>
            {job.salary && (job.salary.min || job.salary.max) && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <span className="font-medium">
                  {job.salary.min && job.salary.max
                      ? `₹${job.salary.min.toLocaleString()} - ₹${job.salary.max.toLocaleString()} ${t('perMonth')}`
                    : job.salary.min
                    ? `${t('from')} ₹${job.salary.min.toLocaleString()} ${t('perMonth')}`
                    : t('competitive')}
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-blue-500/10 text-blue-500 border border-blue-500/20 rounded-full text-xs font-medium">
                {job.type === 'Full-time' ? 'Onsite' : job.type}
              </span>
              {job.status === 'active' && (
                <span className="px-3 py-1 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-medium">
                  {t('featured')}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Users size={18} />
              <span className="font-medium">{job.applicationsCount} applications</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content - White Background */}
          <div className="lg:col-span-2 bg-background rounded-xl lg:rounded-2xl p-4 sm:p-6 lg:p-8">
            {/* Job Overview */}
            <div className="mb-8">
              <h2 className="text-2xl font-black text-primary mb-4">{t('jobOverview')}</h2>
              <p className="text-muted-foreground leading-relaxed">{job.description}</p>
            </div>

            {/* Responsibilities */}
            {job.requirements && job.requirements.length > 0 && (
              <div className="mb-8">
                <h2 className="text-2xl font-black text-primary mb-4">{t('requirements')}</h2>
                <ul className="space-y-3">
                  {job.requirements.map((req, index) => (
                    <li key={index} className="flex items-start gap-3 text-muted-foreground">
                      <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-primary mt-2" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Sidebar - Dark Theme */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border rounded-xl lg:rounded-2xl p-4 sm:p-6 lg:sticky lg:top-8">
              {deadlineDate && (
                <div className="mb-6 pb-6 border-b border-border">
                  <p className="text-sm text-muted-foreground mb-4">
                    {t('applicationEnds')} {deadlineDate}
                  </p>
                  <Link
                    href={`/careers/${job._id}/apply`}
                    className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all duration-200"
                  >
                    {t('apply')}
                    <ArrowRight size={18} />
                  </Link>
                </div>
              )}

              <div className="space-y-4">
                <div className="flex items-center gap-3 text-sm">
                  <Calendar size={18} className="text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">{t('postedOn')}</p>
                    <p className="font-medium text-foreground">{postedDate}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <MapPin size={18} className="text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">{t('location')}</p>
                    <p className="font-medium text-foreground">{job.location}</p>
                  </div>
                </div>
                {job.salary && (job.salary.min || job.salary.max) && (
                  <div className="flex items-center gap-3 text-sm">
                    <DollarSign size={18} className="text-muted-foreground" />
                    <div>
                      <p className="text-muted-foreground">{t('salary')}</p>
                      <p className="font-medium text-foreground">
                        {job.salary.min && job.salary.max
                          ? `₹${job.salary.min.toLocaleString()} - ₹${job.salary.max.toLocaleString()}`
                          : job.salary.min
                          ? `${t('from')} ₹${job.salary.min.toLocaleString()}`
                          : t('competitive')}
                      </p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 text-sm">
                  <Briefcase size={18} className="text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">{t('type')}</p>
                    <p className="font-medium text-foreground">{job.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Users size={18} className="text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">{t('applications')}</p>
                    <p className="font-medium text-foreground">{job.applicationsCount}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle size={18} className="text-green-500" />
                  <div>
                    <p className="text-muted-foreground">{t('status')}</p>
                    <p className="font-medium text-foreground capitalize">{job.status}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <Hourglass size={18} className="text-muted-foreground" />
                  <div>
                    <p className="text-muted-foreground">{t('internship')}</p>
                    <p className="font-medium text-foreground">{t('no')}</p>
                  </div>
                </div>
              </div>

              {!deadlineDate && (
                <Link
                  href={`/careers/${job._id}/apply`}
                  className="mt-6 w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all duration-200"
                >
                  {t('apply')}
                  <ArrowRight size={18} />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

