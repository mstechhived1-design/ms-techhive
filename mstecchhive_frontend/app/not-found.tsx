'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { ArrowRight, Home } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

// Characters for hacking effect
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()_+-=[]{}|;:,.<>?';

function HackingNumber({ target, delay = 0 }: { target: string; delay?: number }) {
  const [display, setDisplay] = useState(' ');
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const resolvedRef = useRef(false);

  useEffect(() => {
    const startTime = Date.now();
    const duration = 1500 + Math.random() * 500; // 1.5-2 seconds of hacking per digit
    const updateInterval = 25; // Update every 25ms for smoother effect

    // Start after delay
    const timeout = setTimeout(() => {
      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        
        if (elapsed < duration && !resolvedRef.current) {
          // Random character
          setDisplay(CHARS[Math.floor(Math.random() * CHARS.length)]);
        } else if (!resolvedRef.current) {
          // Resolve to target
          setDisplay(target);
          resolvedRef.current = true;
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
        }
      }, updateInterval);
    }, delay);

    return () => {
      clearTimeout(timeout);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [target, delay]);

  return <span className="font-mono inline-block min-w-[0.6em] text-center">{display}</span>;
}

export default function NotFound() {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Animate text elements
      if (textRef.current) {
        const children = textRef.current.children;
        gsap.fromTo(
          Array.from(children),
          {
            y: 30,
            opacity: 0
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power2.out',
            stagger: 0.1,
            delay: 2.5 // Wait for hacking animation to complete
          }
        );
      }

      // Animate button
      if (buttonRef.current) {
        gsap.fromTo(
          buttonRef.current,
          {
            y: 20,
            opacity: 0
          },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            ease: 'power2.out',
            delay: 3
          }
        );
      }
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <div 
      ref={containerRef}
      className="min-h-screen bg-background flex items-center justify-center relative overflow-hidden px-6"
    >
      {/* Subtle Background Elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[500px] bg-primary/5 blur-[120px] rounded-full -z-10 pointer-events-none" />
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[80px] rounded-full -z-10 opacity-50" />

      {/* Subtle Grid Pattern */}
      <div 
        className="absolute inset-0 z-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none" 
        style={{ 
          backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', 
          backgroundSize: '40px 40px' 
        }} 
      />

      <div className="max-w-4xl mx-auto text-center relative z-10">
        {/* 404 Number with Hacking Animation */}
        <div className="mb-12">
          <h1 className="text-[10rem] md:text-[14rem] lg:text-[18rem] font-black tracking-tighter text-foreground leading-none font-mono flex items-center justify-center gap-2">
            <HackingNumber target="4" delay={0} />
            <HackingNumber target="0" delay={200} />
            <HackingNumber target="4" delay={400} />
          </h1>
        </div>

        {/* Text Content */}
        <div ref={textRef} className="space-y-6 mb-12">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-black tracking-tighter text-foreground leading-tight">
            Page Not Found
          </h2>

          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed font-medium">
            The page you're looking for doesn't exist or has been moved. 
            Let's get you back on track.
          </p>
        </div>

        {/* Action Button */}
        <div ref={buttonRef} className="flex items-center justify-center">
          <Link
            href="/"
            className="group relative inline-flex items-center gap-3 px-10 py-5 bg-foreground text-background rounded-full font-bold text-base tracking-tight hover:scale-105 transition-all duration-300 shadow-xl hover:shadow-primary/20 overflow-hidden"
          >
            <Home className="w-5 h-5 transition-transform group-hover:scale-110" />
            <span className="relative z-10">Return Home</span>
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 relative z-10" />
            <div className="absolute inset-0 bg-linear-to-r from-primary/0 via-white/10 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </Link>
        </div>

        {/* Decorative Elements */}
        <div className="mt-16 flex items-center justify-center gap-2 text-muted-foreground">
          <div className="w-12 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
          <span className="text-xs font-bold uppercase tracking-widest">MS TECH HIVE</span>
          <div className="w-12 h-px bg-gradient-to-l from-transparent via-primary/50 to-transparent" />
        </div>
      </div>
    </div>
  );
}
