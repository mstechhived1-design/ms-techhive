'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Rocket, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function CTASection() {
  const { t } = useLanguage();

  return (
    <section className="w-full py-8 sm:py-24 px-2 sm:px-6 md:px-12 bg-background relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[500px] bg-primary/5 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[80px] rounded-full -z-10 animate-pulse" />
      
      <div className="max-w-5xl mx-auto">
        <div className="relative bg-card border border-border/50 rounded-[3rem] p-4 sm:p-12 md:p-20 text-center overflow-hidden shadow-2xl group">
          {/* Internal Glow Effect */}
          <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-transparent opacity-50 group-hover:opacity-80 transition-opacity duration-700" />
          
          <div className="relative z-10 flex flex-col items-center gap-8">
            <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center text-primary mb-2 shadow-lg shadow-primary/20">
              <Rocket className="w-8 h-8 animate-bounce" />
            </div>

            <div className="space-y-6">
              <h2 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter leading-tight text-foreground">
                {t('ctaTitle')}
              </h2>
              <p className="text-muted-foreground text-lg md:text-xl font-medium max-w-2xl mx-auto leading-relaxed">
                {t('ctaSubtitle')}
              </p>
            </div>

            <div className="pt-4">
              <Link 
                href="/contact"
                className="group relative inline-flex items-center gap-3 px-10 py-5 rounded-full bg-foreground text-background font-bold text-lg tracking-tight hover:scale-105 transition-all duration-300 shadow-xl hover:shadow-primary/20"
              >
                <span className="relative z-10">{t('ctaButton')}</span>
                <ArrowRight size={20} className="relative z-10 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </div>

          {/* Decorative Corner Accents */}
          <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity">
            <div className="w-32 h-32 border-t-2 border-r-2 border-primary rounded-tr-[3rem]" />
          </div>
          <div className="absolute bottom-0 left-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity">
            <div className="w-32 h-32 border-b-2 border-l-2 border-primary rounded-bl-[3rem]" />
          </div>
        </div>
      </div>
    </section>
  );
}
