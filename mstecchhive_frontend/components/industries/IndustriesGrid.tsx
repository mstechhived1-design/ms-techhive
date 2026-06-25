'use client';

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import { 
  Hospital, 
  GraduationCap, 
  University, 
  Utensils, 
  Building2, 
  Store, 
  HardHat, 
  Truck, 
  Laptop, 
  ShoppingBag, 
  Microscope,
  ArrowRight
} from 'lucide-react';
import industriesData from '@/data/industries.json';
import { createGSAPContext, gpuDefaults, debounce, ScrollTrigger } from '@/lib/utils/gsap';

const iconMap: { [key: string]: React.ComponentType<any> } = {
  Hospital,
  GraduationCap,
  University,
  Utensils,
  Building2,
  Store,
  HardHat,
  Truck,
  Laptop,
  ShoppingBag,
  Microscope
};

export const IndustriesGrid = React.memo(() => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const eventListenersRef = useRef<Array<{ element: HTMLElement; cleanup: () => void }>>([]);

  // Memoized mouse handlers
  const handleMouseMove = useCallback((e: MouseEvent, card: HTMLElement) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    
    gsap.to(card, {
      rotateY: (x - centerX) / 10,
      rotateX: -(y - centerY) / 10,
      duration: 0.5,
      ease: 'power2.out',
      ...gpuDefaults,
    });

    const glow = card.querySelector('.glow') as HTMLElement;
    if (glow) {
      gsap.to(glow, {
        opacity: 1,
        x: x - 150,
        y: y - 150,
        duration: 0.3,
        ...gpuDefaults,
      });
    }
  }, []);

  const handleMouseLeave = useCallback((card: HTMLElement) => {
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 1,
      ease: 'elastic.out(1, 0.3)',
      ...gpuDefaults,
    });
    
    const glow = card.querySelector('.glow') as HTMLElement;
    if (glow) {
      gsap.to(glow, {
        opacity: 0,
        duration: 0.5,
        ...gpuDefaults,
      });
    }
  }, []);

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set cards to visible state immediately and attach mouse handlers
    const cards = containerRef.current.querySelectorAll('.industry-card') as NodeListOf<HTMLElement>;
    
    cards.forEach((card) => {
      // Set to visible state immediately
      gsap.set(card, {
        opacity: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        force3D: true,
      });

      // Debounced mouse handlers
      const debouncedMouseMove = debounce((e: MouseEvent) => handleMouseMove(e, card), 16);
      const mouseLeaveHandler = () => handleMouseLeave(card);

      card.addEventListener('mousemove', debouncedMouseMove);
      card.addEventListener('mouseleave', mouseLeaveHandler);

      // Store cleanup
      eventListenersRef.current.push({
        element: card,
        cleanup: () => {
          card.removeEventListener('mousemove', debouncedMouseMove);
          card.removeEventListener('mouseleave', mouseLeaveHandler);
          debouncedMouseMove.cancel();
        },
      });
    });

    return () => {
      // Remove all event listeners
      eventListenersRef.current.forEach(({ cleanup: removeListeners }) => {
        removeListeners();
      });
      eventListenersRef.current = [];
    };
  }, [handleMouseMove, handleMouseLeave]);

  return (
    <section ref={containerRef} className="py-12 sm:py-32 px-2 sm:px-6 bg-background relative overflow-hidden">
      {/* Cinematic Background */}
      <div className="absolute inset-0 -z-10 opacity-30">
        <div className="absolute top-[20%] left-[10%] w-160 h-160 bg-primary/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[20%] right-[10%] w-120 h-120 bg-blue-500/5 blur-[120px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
          {industriesData.map((industry) => {
            const Icon = iconMap[industry.icon] || Hospital;
            const titleTranslationKey = `industry_${industry.id.replace('-', '_')}_title`;
            const descTranslationKey = `industry_${industry.id.replace('-', '_')}_desc`;
            
            return (
              <div 
                key={industry.id}
                className="industry-card group relative p-4 sm:p-10 rounded-[3rem] bg-card border border-white/10 hover:border-primary/30 shadow-2xl overflow-hidden perspective-1000 transition-colors duration-500"
                style={{ willChange: 'transform' }}
              >
                {/* Magnetic Glow */}
                <div className="glow absolute w-[300px] h-[300px] bg-primary/20 blur-[100px] rounded-full pointer-events-none opacity-0 mix-blend-screen" />
                
                {/* Floating Decoration */}
                <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/5 rounded-full blur-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
                
                <div className="relative z-10 flex flex-col h-full gap-8">
                  <div 
                    className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20 backdrop-blur-xl transition-all duration-700 group-hover:scale-110 group-hover:rotate-6"
                    style={{ color: industry.color }}
                  >
                    <Icon size={40} strokeWidth={1.5} />
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-2xl sm:text-3xl font-black tracking-tighter text-foreground group-hover:text-primary transition-colors duration-500">
                      {t(titleTranslationKey)}
                    </h3>
                    <p className="text-muted-foreground font-medium leading-relaxed tracking-tight">
                      {t(descTranslationKey)}
                    </p>
                  </div>

                  <div className="pt-6 border-t border-white/5 mt-auto flex flex-col gap-6">
                    <div className="flex flex-wrap gap-2">
                      {industry.features.map((feature, i) => (
                        <span 
                          key={i} 
                          className="px-3 py-1 rounded-full bg-foreground/5 text-[10px] font-bold uppercase tracking-widest text-muted-foreground border border-white/5 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500"
                          style={{ transitionDelay: `${i * 100}ms` }}
                        >
                          {feature}
                        </span>
                      ))}
                    </div>

                    <button className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.3em] text-primary group/btn active:scale-95 transition-transform">
                      View Solution <ArrowRight size={14} className="group-hover/btn:translate-x-2 transition-transform" />
                    </button>
                  </div>
                </div>

                {/* Corner Accent */}
                <div className="absolute top-0 right-0 w-24 h-24 pointer-events-none overflow-hidden">
                  <div className="absolute top-2 right-2 w-12 h-px bg-primary/20 rotate-45" />
                  <div className="absolute top-4 right-4 w-6 h-px bg-primary/40 rotate-45" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});

IndustriesGrid.displayName = 'IndustriesGrid';
