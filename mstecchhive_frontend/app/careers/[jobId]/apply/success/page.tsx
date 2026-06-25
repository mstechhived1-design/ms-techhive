'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { jobService, type Job } from '@/lib/services';
import { CheckCircle2, ArrowRight, Home, User } from 'lucide-react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';

interface ApplicantInfo {
  applicantId: string;
  totalApplications: number;
  isNewApplicant: boolean;
}

export default function ApplicationSuccessPage() {
  const params = useParams();
  const router = useRouter();
  const { t } = useLanguage();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [applicantInfo, setApplicantInfo] = useState<ApplicantInfo | null>(null);

  useEffect(() => {
    if (params.jobId) {
      fetchJob(params.jobId as string);
    }
    
    // Get applicant info from sessionStorage
    const storedInfo = sessionStorage.getItem('applicantInfo');
    if (storedInfo) {
      try {
        setApplicantInfo(JSON.parse(storedInfo));
        // Clear it after reading
        sessionStorage.removeItem('applicantInfo');
      } catch (error) {
        console.error('Error parsing applicant info:', error);
      }
    }
  }, [params.jobId]);

  const fetchJob = async (id: string) => {
    try {
      setLoading(true);
      const response = await jobService.getJob(id);
      setJob(response.data || null);
    } catch (error) {
      console.error('Error fetching job:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">{t('loading')}</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="w-full max-w-2xl bg-card border border-border rounded-3xl p-8 md:p-12 text-center">
        <div className="mb-8">
          <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 size={48} className="text-green-500" />
          </div>
          <h1 className="text-4xl font-black tracking-tighter text-foreground mb-4">
            {t('applicationSent')}
          </h1>
          <p className="text-lg text-muted-foreground mb-2">
            {t('thankYouForApplying')}
          </p>
          {job && (
            <p className="text-2xl font-bold text-primary mb-8">
              {job.title}
            </p>
          )}
          
          {/* Applicant ID Display */}
          {applicantInfo && (
            <div className="mt-6 p-4 bg-primary/10 border border-primary/20 rounded-xl">
              <div className="flex items-center justify-center gap-2 mb-2">
                <User className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium text-muted-foreground">Your Applicant ID</span>
              </div>
              <p className="text-2xl font-black text-primary tracking-wider font-mono">
                {applicantInfo.applicantId}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                {applicantInfo.isNewApplicant 
                  ? 'This is your first application with us!' 
                  : `You have submitted ${applicantInfo.totalApplications} application(s) with us.`
                }
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Please save this ID for future reference
              </p>
            </div>
          )}
        </div>

        <div className="bg-muted/30 rounded-2xl p-6 mb-8 text-left">
          <h2 className="text-lg font-bold text-foreground mb-4">{t('whatsNext')}</h2>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex items-start gap-3">
              <CheckCircle2 size={20} className="text-green-500 shrink-0 mt-0.5" />
              <span>{t('receivedApplication')}</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 size={20} className="text-green-500 shrink-0 mt-0.5" />
              <span>{t('teamWillGetBack')}</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 size={20} className="text-green-500 shrink-0 mt-0.5" />
              <span>{t('emailConfirmation')}</span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 size={20} className="text-green-500 shrink-0 mt-0.5" />
              <span>You can reapply for other positions after 3 months if not selected</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/careers"
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-bold transition-all duration-200"
          >
            {t('viewMoreJobs')}
            <ArrowRight size={18} />
          </Link>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 px-6 py-3 bg-muted hover:bg-muted/80 text-foreground rounded-xl font-medium transition-all duration-200"
          >
            <Home size={18} />
            {t('backToHome')}
          </Link>
        </div>
      </div>
    </div>
  );
}

