'use client';

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import { createGSAPContext, gpuDefaults, debounce, ScrollTrigger } from '@/lib/utils/gsap';

interface Stat {
  value: number;
  suffix: string;
  label: string;
  color: string;
}

export const AboutStats = React.memo(() => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const eventListenersRef = useRef<Array<{ element: HTMLElement; events: Array<() => void> }>>([]);

  // Memoize stats to prevent recreation
  const stats = useMemo<Stat[]>(() => [
    { value: 50, suffix: "+", label: t('projectsCompleted'), color: '#3B82F6' },
    { value: 12, suffix: "", label: t('industriesServed'), color: '#EC4899' },
    { value: 50, suffix: "+", label: t('happyClients'), color: '#10B981' },
    { value: 2, suffix: "", label: t('yearsExperience'), color: '#D4AF37' },
  ], [t]);

  // Memoized mouse handlers to prevent recreation
  const handleMouseMove = useCallback((e: MouseEvent, card: HTMLElement) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    const glow = card.querySelector('.glow') as HTMLElement;
    if (glow) {
      gsap.to(glow, {
        opacity: 1,
        x: x,
        y: y,
        duration: 0.5,
        ...gpuDefaults,
      });
    }
    
    gsap.to(card, {
      rotateY: (x - rect.width / 2) / 10,
      rotateX: -(y - rect.height / 2) / 10,
      duration: 0.5,
      ease: 'power2.out',
      ...gpuDefaults,
    });
  }, []);

  const handleMouseLeave = useCallback((card: HTMLElement) => {
    const glow = card.querySelector('.glow') as HTMLElement;
    if (glow) {
      gsap.to(glow, {
        opacity: 0,
        duration: 0.5,
        ...gpuDefaults,
      });
    }
    
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 1,
      ease: 'elastic.out(1, 0.3)',
      ...gpuDefaults,
    });
  }, []);

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set cards to visible state immediately and set counter values
    const cards = containerRef.current.querySelectorAll('.stat-card') as NodeListOf<HTMLElement>;
    cards.forEach((card, i) => {
      gsap.set(card, {
        opacity: 1,
        y: 0,
        force3D: true,
      });
      card.style.willChange = 'transform, opacity';

      // Set counter values immediately
      const valueElement = card.querySelector('.stat-value') as HTMLElement;
      const targetValue = stats[i]?.value || 0;
      if (valueElement) {
        valueElement.innerText = targetValue.toString();
      }

      // Attach mouse handlers
      const debouncedMouseMove = debounce((e: MouseEvent) => handleMouseMove(e, card), 16);
      const mouseLeaveHandler = () => handleMouseLeave(card);

      card.addEventListener('mousemove', debouncedMouseMove);
      card.addEventListener('mouseleave', mouseLeaveHandler);

      // Store for cleanup
      eventListenersRef.current.push({
        element: card,
        events: [
          () => card.removeEventListener('mousemove', debouncedMouseMove),
          () => card.removeEventListener('mouseleave', mouseLeaveHandler),
        ],
      });
    });

    // Cleanup function
    return () => {
      // Remove all event listeners
      eventListenersRef.current.forEach(({ events }) => {
        events.forEach(removeListener => removeListener());
      });
      eventListenersRef.current = [];
    };
  }, [stats, handleMouseMove, handleMouseLeave]);

  return (
    <section ref={containerRef} className="py-12 sm:py-32 bg-background relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-2 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, idx) => (
            <div
              key={`${stat.label}-${idx}`}
              className="stat-card relative group p-4 sm:p-12 rounded-[3.5rem] bg-card/30 backdrop-blur-3xl border border-white/5 shadow-2xl overflow-hidden perspective-1000 transition-all duration-500"
              style={{ willChange: 'transform' }}
            >
              {/* Radial Glow */}
              <div className="glow absolute top-0 left-0 w-64 h-64 -translate-x-1/2 -translate-y-1/2 bg-primary/20 blur-[100px] rounded-full pointer-events-none opacity-0" />
              
              <div className="relative z-10 flex flex-col items-center gap-6">
                <div 
                  className="w-1.5 h-12 rounded-full opacity-20 group-hover:opacity-100 transition-all duration-500"
                  style={{ backgroundColor: stat.color }}
                />
                
                <div className="flex flex-col items-center">
                   <div className="text-4xl md:text-5xl font-black tracking-tighter text-foreground tabular-nums flex items-baseline leading-none mb-2">
                    <span className="stat-value">0</span>
                    <span className="text-2xl text-primary ml-1 font-bold">{stat.suffix}</span>
                  </div>
                  <div className="h-px w-0 bg-primary/30 group-hover:w-full transition-all duration-700" />
                </div>

                <p className="text-xs md:text-sm font-black uppercase tracking-[0.3em] text-muted-foreground group-hover:text-foreground transition-colors duration-500 text-center leading-relaxed max-w-[120px]">
                  {stat.label}
                </p>
              </div>

              {/* Artistic geometric background element */}
              <div className="absolute -bottom-6 -right-6 w-24 h-24 border border-white/5 rounded-full opacity-0 group-hover:opacity-10 group-hover:scale-150 transition-all duration-1000" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
});

AboutStats.displayName = 'AboutStats';
