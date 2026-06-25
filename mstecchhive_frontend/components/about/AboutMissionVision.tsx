'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import { Target, Eye } from 'lucide-react';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

// Memoize icons to prevent recreation
const TargetIcon = React.memo(() => <Target size={40} className="floating-icon" />);
TargetIcon.displayName = 'TargetIcon';

const EyeIcon = React.memo(() => <Eye size={40} className="floating-icon" />);
EyeIcon.displayName = 'EyeIcon';

export const AboutMissionVision = React.memo(() => {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLDivElement>(null);
  const missionRef = useRef<HTMLDivElement>(null);
  const visionRef = useRef<HTMLDivElement>(null);

  // Memoize translations
  const translations = useMemo(() => ({
    missionTitle: t('ourMissionTitle'),
    missionDesc: t('ourMissionDesc'),
    visionTitle: t('ourVisionTitle'),
    visionDesc: t('ourVisionDesc'),
  }), [t]);

  useEffect(() => {
    if (!sectionRef.current || typeof window === 'undefined') return;

    // Preload: Set elements to visible state immediately (no animations)
    if (missionRef.current) {
      gsap.set(missionRef.current, {
        x: 0,
        opacity: 1,
        force3D: true,
      });
    }

    if (visionRef.current) {
      gsap.set(visionRef.current, {
        x: 0,
        opacity: 1,
        force3D: true,
      });
    }
  }, [translations]);

  return (
    <section ref={sectionRef} className="py-12 sm:py-40 bg-background relative overflow-hidden">
      {/* Artistic background blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full -z-10">
        <div className="absolute top-[20%] left-[10%] w-[30%] h-[40%] bg-primary/5 blur-[150px] rounded-full rotate-45" />
        <div className="absolute bottom-[20%] right-[10%] w-[40%] h-[30%] bg-blue-600/5 blur-[150px] rounded-full -rotate-12" />
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-6 flex flex-col gap-12 sm:gap-24 relative z-10">
        {/* Mission - Left Aligned */}
        <div ref={missionRef} className="flex flex-col md:flex-row items-center gap-12 md:pr-20 lg:pr-32">
           <div className="relative group shrink-0">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2.5rem] bg-primary/10 flex items-center justify-center text-primary border border-primary/20 backdrop-blur-3xl transition-transform duration-700 group-hover:scale-110">
              <TargetIcon />
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-px w-8 bg-primary/40" />
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-primary">01. Our Purpose</span>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tighter leading-none text-foreground">
              {translations.missionTitle}
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed font-medium tracking-tight max-w-xl">
              {translations.missionDesc}
            </p>
          </div>
        </div>

        {/* Vision - Right Aligned */}
        <div ref={visionRef} className="flex flex-col md:flex-row-reverse items-center gap-12 md:pl-20 lg:pl-32">
          <div className="relative group shrink-0">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-[2.5rem] bg-foreground flex items-center justify-center text-background shadow-[0_40px_80px_-20px_rgba(0,0,0,0.4)] transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-3">
              <EyeIcon />
            </div>
            <div className="absolute -bottom-3 -left-3 w-12 h-12 bg-primary rounded-full flex items-center justify-center text-background shadow-2xl animate-pulse">
               <span className="font-black text-sm">Hive</span>
            </div>
          </div>
          <div className="space-y-4 text-right md:text-left flex flex-col items-end md:items-start">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-muted-foreground/60">02. Our Vision</span>
              <div className="h-px w-8 bg-muted-foreground/20" />
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-black tracking-tighter leading-none text-foreground">
              {translations.visionTitle}
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground leading-relaxed font-medium tracking-tight max-w-xl">
              {translations.visionDesc}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
});

AboutMissionVision.displayName = 'AboutMissionVision';
