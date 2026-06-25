'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Minus } from 'lucide-react';
import { jobService, type Job } from '@/lib/services';
import { useLanguage } from '@/contexts/LanguageContext';
import { parseTranslation } from '@/utils/parseTranslation';

export function JobOpenings() {
  const router = useRouter();
  const { t } = useLanguage();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const response = await jobService.getJobs({ status: 'active' });
      // Extract data from BaseApiResponse
      setJobs(response.data || []);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setJobs([]); // Set empty array on error
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <section className="py-12 sm:py-32 bg-background border-t border-border/50">
        <div className="container mx-auto px-2 sm:px-6 text-center">
          <p className="text-muted-foreground">{t('loading')}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-16 lg:py-24 bg-background border-t border-border/50">
      <div className="container mx-auto px-2 sm:px-6">
        <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-8">
          <div className="max-w-xl">
            <h2 className="text-3xl md:text-5xl font-light tracking-tight mb-6">
              {parseTranslation(t('ourCurrentOpenings'))}
            </h2>
            <p className="text-muted-foreground font-light leading-relaxed">
              {t('openingsSubtitle')}
            </p>
          </div>
          <div className="hidden md:block">
            <div className="flex items-center gap-2 text-primary font-bold uppercase tracking-widest text-[10px]">
              <Minus className="w-8" /> {t('scrollToExplore')}
            </div>
          </div>
        </div>
        
        {!jobs || jobs.length === 0 ? (
          <div className="text-center py-12 bg-card border border-border rounded-3xl">
            <p className="text-muted-foreground">{t('noJobOpenings')}</p>
          </div>
        ) : (
        <div className="grid grid-cols-1 gap-px bg-border/20 border border-border/20 rounded-3xl overflow-hidden">
            {jobs.map((job) => (
              <div
                key={job._id}
              className="group relative bg-background p-6 sm:p-10 md:p-14 hover:bg-muted/30 transition-colors cursor-pointer"
                onClick={() => router.push(`/careers/${job._id}`)}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-10">
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-primary px-3 py-1 rounded-full bg-primary/5 border border-primary/20">
                      {job.department}
                    </span>
                    <span className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
                      / {job.location}
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl md:text-4xl font-light tracking-tight group-hover:pl-4 transition-all duration-500">
                    {job.title}
                  </h3>
                </div>
                <div className="flex items-center gap-6">
                  <span className="text-sm font-light text-muted-foreground hidden lg:block">
                    {job.type}
                  </span>
                  <div className="w-12 h-12 rounded-full border border-border flex items-center justify-center group-hover:bg-primary group-hover:border-primary transition-all duration-500">
                    <ArrowRight className="w-5 h-5 group-hover:text-primary-foreground group-hover:translate-x-1 transition-all duration-500" />
                  </div>
                </div>
              </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
