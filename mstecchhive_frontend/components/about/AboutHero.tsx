'use client';

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { gsap } from 'gsap';
import Image from 'next/image';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

// Memoized character splitter to prevent recreation
const splitText = (text: string) => {
  return text.split('').map((char, i) => (
    <span key={`${char}-${i}`} className="char inline-block">
      {char === ' ' ? '\u00A0' : char}
    </span>
  ));
};

export const AboutHero = React.memo(() => {
  const { t } = useLanguage();
  const sectionRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<gsap.Context | null>(null);

  // Memoize text content to prevent unnecessary re-renders
  const subtitle = useMemo(() => t('aboutPageSubtitle'), [t]);

  useEffect(() => {
    if (!sectionRef.current || typeof window === 'undefined') return;

    // Preload: Set elements to visible state immediately (no animations)
    const titleChars = sectionRef.current.querySelectorAll('.char');
    titleChars.forEach((char) => {
      gsap.set(char, {
        y: 0,
        opacity: 1,
        rotateX: 0,
        force3D: true,
      });
    });

    if (textRef.current) {
      gsap.set(textRef.current, {
        y: 0,
        opacity: 1,
        force3D: true,
      });
    }

    if (imageRef.current) {
      gsap.set(imageRef.current, {
        scale: 1,
        rotate: 0,
        opacity: 1,
        force3D: true,
      });
    }

    if (bgRef.current) {
      bgRef.current.style.willChange = 'transform';
      gsap.set(bgRef.current, { force3D: true });
    }
  }, [subtitle]);

  // Memoize split text to prevent recreation
  const aboutText = useMemo(() => splitText("About"), []);
  const companyText = useMemo(() => splitText("MS Tech Hive"), []);

  return (
    <section 
      ref={sectionRef} 
      className="relative w-full min-h-screen flex items-center pt-24 sm:pt-32 pb-12 sm:pb-20 px-2 sm:px-6 overflow-hidden bg-background select-none"
    >
      {/* Dynamic Artistic Background */}
      <div ref={bgRef} className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute top-[-10%] right-[-5%] w-[60%] h-[80%] bg-primary/20 blur-[150px] rounded-full mix-blend-screen animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[70%] bg-blue-600/10 blur-[120px] rounded-full mix-blend-multiply" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]" />
      </div>

      <div className="max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
        <div className="flex flex-col gap-8 relative z-10">
          <div className="overflow-hidden">
            <div className="inline-flex items-center gap-3 px-6 py-2 rounded-full bg-primary/10 border border-primary/20 backdrop-blur-md text-[11px] font-black uppercase tracking-[0.3em] text-primary">
              <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
              <span className="whitespace-nowrap">MS Tech Hive Heritage</span>
            </div>
          </div>
          
          <h1 ref={titleRef} className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[0.95] text-foreground perspective-1000">
            <div className="word-line overflow-hidden py-1">
              <span className="word inline-block whitespace-nowrap">
                {aboutText}
              </span>
            </div>
            <div className="word-line overflow-hidden py-1">
              <span className="word inline-block whitespace-nowrap text-primary">
                {companyText}
              </span>
            </div>
          </h1>

          <div className="max-w-lg">
            <p ref={textRef} className="text-lg md:text-xl text-muted-foreground font-medium leading-relaxed tracking-tight border-l-2 border-primary/30 pl-6">
              {subtitle}
            </p>
          </div>

          <div className="flex gap-4 mt-4">
            <div className="w-12 h-px bg-primary self-center" />
            <span className="text-xs font-bold tracking-widest uppercase opacity-40">Est. 2024</span>
          </div>
        </div>

        <div className="relative group perspective-2000 w-full lg:w-[480px] lg:ml-auto">
          <div 
            ref={imageRef} 
            className="relative w-full aspect-square md:aspect-4/5 rounded-[3rem] overflow-hidden border border-white/10 shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] bg-zinc-900"
            style={{ willChange: 'transform' }}
          >
            <Image 
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&q=80&w=2000"
              alt="Our Visionaries"
              fill
              className="object-cover grayscale hover:grayscale-0 transition-all duration-1000 scale-105 group-hover:scale-110"
              priority
              sizes="(max-width: 768px) 100vw, 480px"
              loading="eager"
            />
            <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-transparent opacity-60" />
            
            {/* Artistic Overlay */}
            <div className="absolute bottom-12 left-12 right-12 p-8 rounded-[2rem] bg-white/5 backdrop-blur-2xl border border-white/10 translate-y-10 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-700">
              <p className="text-white/80 text-sm font-medium leading-relaxed">
                "We don't just build software; we architect the digital future of human connection."
              </p>
            </div>
          </div>

          {/* Decorative Corner Element */}
          <div className="absolute -top-10 -right-10 w-40 h-40 border-t-2 border-r-2 border-primary/30 rounded-tr-[5rem] pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 border-b-2 border-l-2 border-primary/30 rounded-bl-[5rem] pointer-events-none" />
        </div>
      </div>
    </section>
  );
});

AboutHero.displayName = 'AboutHero';
