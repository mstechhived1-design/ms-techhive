'use client';

import React, { useEffect, useRef } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation } from '@/hooks/useTranslation';
import gsap from 'gsap';

export function IndustriesHero() {
  const { t } = useLanguage();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Translate dynamic content
  const badgeText = useTranslation('Industry Expertise', 'Industry Expertise');
  const titlePart1 = useTranslation('Industries We', 'Industries We');
  const titlePart2 = useTranslation('Empower', 'Empower');
  const description = useTranslation(
    "At MS Tech Hive, we don't just provide software; we architect transformative digital ecosystems tailored to the pulse of your specific industry. From automating life-critical workflows in healthcare to optimizing massive supply chains in construction, our solutions are engineered to solve the unique complexities of modern business landscapes.",
    "At MS Tech Hive, we don't just provide software; we architect transformative digital ecosystems tailored to the pulse of your specific industry. From automating life-critical workflows in healthcare to optimizing massive supply chains in construction, our solutions are engineered to solve the unique complexities of modern business landscapes."
  );

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set elements to visible state immediately (no animations)
    const chars = titleRef.current?.innerText.split('') || [];
    if (titleRef.current) {
      titleRef.current.innerHTML = chars.map(char => 
        `<span class="char inline-block">${char === ' ' ? '&nbsp;' : char}</span>`
      ).join('');

      // Set all chars to visible immediately
      const charElements = containerRef.current.querySelectorAll('.char');
      charElements.forEach((char) => {
        gsap.set(char, {
          opacity: 1,
          y: 0,
          rotateX: 0,
          force3D: true,
        });
      });
    }

    const badge = containerRef.current.querySelector('.hero-badge');
    if (badge) {
      gsap.set(badge, {
        opacity: 1,
        y: 0,
        force3D: true,
      });
    }
  }, []);

  return (
    <section ref={containerRef} className="relative pt-24 sm:pt-40 pb-12 sm:pb-20 px-2 sm:px-6 overflow-hidden bg-background">
      {/* Abstract Background Art */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-primary/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-1/3 h-1/3 bg-blue-500/5 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10 text-center">
        <div className="hero-badge inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-black uppercase tracking-[0.4em] text-primary mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
          {badgeText.translatedText}
        </div>
        
        <h1 ref={titleRef} className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl font-black tracking-tighter leading-[0.9] text-foreground perspective-1000 mb-10">
          {titlePart1.translatedText} <span className="text-primary italic">{titlePart2.translatedText}</span>
        </h1>

        <p className="text-lg md:text-xl text-muted-foreground font-medium max-w-4xl mx-auto leading-relaxed tracking-tight border-b border-primary/10 pb-12">
          {description.translatedText}
        </p>
      </div>
    </section>
  );
}
