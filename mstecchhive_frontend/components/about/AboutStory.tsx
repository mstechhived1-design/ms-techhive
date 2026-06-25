'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

export const AboutStory = React.memo(() => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const textContainerRef = useRef<HTMLDivElement>(null);

  // Memoize translations
  const translations = useMemo(() => ({
    storyTitle: t('ourStoryTitle'),
    storyDesc1: t('ourStoryDesc1'),
    storyDesc2: t('ourStoryDesc2'),
    storyDesc3: t('ourStoryDesc3'),
  }), [t]);

  useEffect(() => {
    if (!containerRef.current || !textContainerRef.current || typeof window === 'undefined') return;

    // Preload: Set text to visible state immediately (no animations)
    const paragraphs = textContainerRef.current.querySelectorAll('p');
    paragraphs.forEach((p) => {
      gsap.set(p, {
        opacity: 1,
        y: 0,
        filter: 'blur(0px)',
        force3D: true,
      });
    });
  }, [translations]);

  return (
    <section ref={containerRef} className="py-20 sm:py-60 px-2 sm:px-6 bg-foreground text-background dark:bg-zinc-950 dark:text-white rounded-[2rem] sm:rounded-[5rem] mx-2 sm:mx-4 md:mx-10 my-20 relative overflow-hidden">
      {/* Cinematic Background Elements */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="story-bg-circle absolute top-[10%] left-[20%] w-160 h-160 bg-primary/20 blur-[150px] rounded-full" />
        <div className="story-bg-circle absolute bottom-[10%] right-[20%] w-120 h-120 bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-5xl mx-auto relative z-10 flex flex-col gap-24">
        <div className="text-center space-y-8">
           <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full border border-background/20 text-[10px] font-black uppercase tracking-[0.4em] opacity-60">
            Our Journey
          </div>
          <h2 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter leading-none">
            {translations.storyTitle}
          </h2>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full" />
        </div>

        <div ref={textContainerRef} className="space-y-12 text-lg md:text-2xl font-medium tracking-tight leading-relaxed">
          <p className="opacity-80 hover:opacity-100 transition-opacity duration-500">
            {translations.storyDesc1}
          </p>
          
          <div className="relative py-8">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary/40 rounded-full" />
            <p className="pl-8 italic text-primary font-black leading-tight md:text-4xl tracking-tighter">
              {translations.storyDesc2}
            </p>
          </div>

          <p className="opacity-60 hover:opacity-100 transition-opacity duration-500 max-w-2xl ml-auto text-right">
            {translations.storyDesc3}
          </p>
        </div>
      </div>

      {/* Aesthetic Bottom Decor */}
      <div className="absolute bottom-20 left-1/2 -translate-x-1/2 flex items-center gap-12 opacity-10">
        <span className="text-9xl font-black tracking-tighter">2024</span>
        <div className="w-40 h-px bg-current" />
        <span className="text-9xl font-black tracking-tighter italic">BEYOND</span>
      </div>
    </section>
  );
});

AboutStory.displayName = 'AboutStory';
