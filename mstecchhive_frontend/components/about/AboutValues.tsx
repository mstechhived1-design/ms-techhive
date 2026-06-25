'use client';

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import { Lightbulb, Heart, ShieldCheck, Users, Zap } from 'lucide-react';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

interface Value {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  accent: string;
}

// Memoized icon components
const LightbulbIcon = React.memo(() => <Lightbulb className="w-10 h-10" />);
LightbulbIcon.displayName = 'LightbulbIcon';

const HeartIcon = React.memo(() => <Heart className="w-10 h-10" />);
HeartIcon.displayName = 'HeartIcon';

const ShieldCheckIcon = React.memo(() => <ShieldCheck className="w-10 h-10" />);
ShieldCheckIcon.displayName = 'ShieldCheckIcon';

const UsersIcon = React.memo(() => <Users className="w-10 h-10" />);
UsersIcon.displayName = 'UsersIcon';

export const AboutValues = React.memo(() => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  // Memoize values array
  const values = useMemo<Value[]>(() => [
    {
      icon: <LightbulbIcon />,
      title: "Innovation",
      description: t('innovationDesc'),
      color: "from-amber-400/30 to-orange-500/30",
      accent: '#F59E0B'
    },
    {
      icon: <HeartIcon />,
      title: t('customerFirst'),
      description: t('customerFirstDesc'),
      color: "from-rose-400/30 to-red-500/30",
      accent: '#E11D48'
    },
    {
      icon: <ShieldCheckIcon />,
      title: t('excellence'),
      description: t('excellenceDesc'),
      color: "from-blue-400/30 to-indigo-500/30",
      accent: '#2563EB'
    },
    {
      icon: <UsersIcon />,
      title: t('collaboration'),
      description: t('collaborationDesc'),
      color: "from-emerald-400/30 to-teal-500/30",
      accent: '#059669'
    }
  ], [t]);

  // Memoized subtitle
  const subtitle = useMemo(() => t('ourValuesSubtitle'), [t]);

  // Memoized hover handlers
  const handleMouseEnter = useCallback((card: HTMLElement) => {
    gsap.to(card, { 
      scale: 1.05, 
      y: -10, 
      duration: 0.4, 
      ease: 'power2.out',
      ...gpuDefaults,
    });
  }, []);

  const handleMouseLeave = useCallback((card: HTMLElement) => {
    gsap.to(card, { 
      scale: 1, 
      y: 0, 
      duration: 0.6, 
      ease: 'elastic.out(1, 0.3)',
      ...gpuDefaults,
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set cards to visible state immediately
    const cards = containerRef.current.querySelectorAll('.value-card') as NodeListOf<HTMLElement>;
    cards.forEach((card) => {
      gsap.set(card, {
        scale: 1,
        opacity: 1,
        y: 0,
        force3D: true,
      });
      card.style.willChange = 'transform, opacity';

      // Attach hover handlers
      const mouseEnterHandler = () => handleMouseEnter(card);
      const mouseLeaveHandler = () => handleMouseLeave(card);
      
      card.addEventListener('mouseenter', mouseEnterHandler);
      card.addEventListener('mouseleave', mouseLeaveHandler);
    });
  }, [values, handleMouseEnter, handleMouseLeave]);

  return (
    <section ref={containerRef} className="py-12 sm:py-40 px-2 sm:px-6 bg-background relative">
      {/* Aesthetic Border */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[80%] h-px bg-linear-to-r from-transparent via-primary/20 to-transparent" />

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-end mb-24 gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Zap size={20} className="text-primary animate-pulse" />
              <span className="text-xs font-black uppercase tracking-[0.4em] text-primary">Core Philosophy</span>
            </div>
            <h2 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter text-foreground leading-[0.9]">
              Values that <br />Drive the <span className="text-primary italic">Hive</span>
            </h2>
          </div>
          <p className="text-muted-foreground text-xl font-medium max-w-sm leading-relaxed border-l-2 border-primary/20 pl-8">
            {subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {values.map((v, i) => (
            <div
              key={`${v.title}-${i}`}
              className="value-card relative group p-4 sm:p-12 rounded-[4rem] bg-card/40 backdrop-blur-3xl border border-white/5 shadow-2xl overflow-hidden flex flex-col gap-12 transition-colors hover:border-primary/40"
              style={{ willChange: 'transform' }}
            >
              {/* Artistic Glow */}
              <div className={`absolute -top-20 -right-20 w-48 h-48 bg-linear-to-br ${v.color} blur-[80px] opacity-0 group-hover:opacity-100 transition-opacity duration-700`} />
              
              <div className="w-20 h-20 rounded-3xl bg-background/50 flex items-center justify-center text-primary shadow-inner border border-white/5 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3">
                {v.icon}
              </div>

              <div className="space-y-6 relative z-10">
                <h3 className="text-3xl font-black tracking-tighter text-foreground group-hover:text-primary transition-colors duration-500">{v.title}</h3>
                <p className="text-muted-foreground text-base leading-relaxed font-medium opacity-70 group-hover:opacity-100 transition-all duration-500">
                  {v.description}
                </p>
              </div>

              {/* Progress-like indicator bottom */}
              <div className="mt-auto h-1 w-12 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full w-0 group-hover:w-full transition-all duration-1000 ease-expo"
                  style={{ backgroundColor: v.accent }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

AboutValues.displayName = 'AboutValues';
