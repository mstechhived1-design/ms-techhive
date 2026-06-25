'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { gsap } from 'gsap';

interface LoadingScreenProps {
  /** Path to redirect to after animation completes. If not provided, no redirect occurs. */
  redirectTo?: string;
  /** Duration in seconds for the animation to play before redirecting. Default is auto-calculated based on animation. */
  duration?: number;
  /** Number of times to play the animation cycle. Default is 2. */
  cycles?: number;
}

export function LoadingScreen({ 
  redirectTo, 
  duration,
  cycles = 2 
}: LoadingScreenProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(true);
  const [svgContent, setSvgContent] = useState<string>('');
  const svgContainerRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRefs = useRef<SVGPathElement[]>([]);
  const pathLengths = useRef<number[]>([]);

  // Optimize GSAP for performance
  useEffect(() => {
    // Disable lag smoothing for smoother animations
    gsap.ticker.lagSmoothing(0);
    // Use high performance mode
    gsap.config({ force3D: true });
  }, []);

  // Load SVG content with caching
  useEffect(() => {
    fetch('/logo/tortoise-main copy.svg', { cache: 'force-cache' })
      .then((res) => res.text())
      .then((text) => {
        setSvgContent(text);
      })
      .catch((err) => console.error('Failed to load SVG:', err));
  }, []);

  useEffect(() => {
    if (!svgContent || !svgContainerRef.current) return;

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Use requestAnimationFrame for smoother initialization
    const rafId = requestAnimationFrame(() => {
      const paths = svgContainerRef.current?.querySelectorAll('path');
      if (!paths || paths.length === 0) return;

      pathRefs.current = Array.from(paths) as SVGPathElement[];
      
      // Pre-calculate path lengths for better performance
      pathLengths.current = pathRefs.current.map(path => path.getTotalLength());

      // Immediately hide all default fill/stroke to prevent flash
      pathRefs.current.forEach((path, index) => {
        path.style.fill = 'none';
        path.style.stroke = 'none';
        path.style.opacity = '0';
        path.style.willChange = 'stroke-dashoffset, opacity, fill';
      });

      // Create optimized animation function
      const animateLogo = () => {
        const tl = gsap.timeline({ defaults: { force3D: true } });

        // Batch initialize all paths at once
        pathRefs.current.forEach((path, index) => {
          const length = pathLengths.current[index];
          gsap.set(path, {
            strokeDasharray: length,
            strokeDashoffset: length,
            fill: 'none',
            stroke: '#D4AF37',
            strokeWidth: 1.5,
            opacity: 0,
          });
        });

        // Faster, smoother path drawing with optimized stagger
        pathRefs.current.forEach((path, index) => {
          tl.to(
            path,
            {
              opacity: 1,
              strokeDashoffset: 0,
              duration: 0.4, // Faster duration
              ease: 'power1.out', // Smoother, faster easing
            },
            index * 0.01 // Tighter stagger for faster animation
          );
        });

        // Fill with gold - faster transition
        tl.to(
          pathRefs.current,
          {
            fill: '#D4AF37',
            stroke: '#D4AF37',
            duration: 0.2, // Faster fill
            ease: 'power1.inOut',
          },
          '-=0.15' // More overlap for smoother transition
        );

        // Remove stroke quickly
        tl.to(
          pathRefs.current,
          {
            stroke: 'none',
            duration: 0.1, // Very fast
          },
          '-=0.1'
        );

        return tl;
      };

      // Create master timeline with optimized settings
      const masterTl = gsap.timeline({ 
        defaults: { force3D: true },
        smoothChildTiming: true 
      });
      
      // Quick fade in
      masterTl.to(svgContainerRef.current, {
        opacity: 1,
        duration: 0.2, // Faster fade in
        ease: 'power2.out',
      });

      // Play animation cycles with minimal delay between
      for (let i = 0; i < cycles; i++) {
        if (i > 0) {
          // Minimal delay between cycles for seamless loop
          masterTl.to({}, { duration: 0.1 });
        }
        masterTl.add(animateLogo());
      }
      
      const animationDuration = duration || masterTl.duration() || cycles * 0.8;

      // Faster container fade in
      gsap.fromTo(containerRef.current, 
        { opacity: 0, scale: 0.99 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.3, // Faster
          ease: 'power2.out',
          force3D: true,
        }
      );

      // Handle redirect with optimized timing
      if (redirectTo) {
        const totalAnimationTime = animationDuration + 0.2; // Minimal buffer
        const redirectTimer = setTimeout(() => {
          gsap.to(containerRef.current, {
            opacity: 0,
            scale: 0.99,
            duration: 0.4, // Faster fade out
            ease: 'power2.in',
            force3D: true,
            onComplete: () => {
              setIsVisible(false);
              document.body.style.overflow = '';
              router.push(redirectTo);
            },
          });
        }, totalAnimationTime * 1000);

        return () => {
          clearTimeout(redirectTimer);
          masterTl.kill();
          cancelAnimationFrame(rafId);
        };
      }

      return () => {
        masterTl.kill();
        cancelAnimationFrame(rafId);
      };
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = '';
    };
  }, [svgContent, router, redirectTo, duration, cycles]);

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-white dark:bg-black overflow-hidden">
      <div
        ref={containerRef}
        className="flex items-center justify-center"
        style={{
          willChange: 'opacity, transform',
        }}
      >
        {/* SVG Logo with Optimized Path Animation */}
        <div className="relative w-80 h-80 md:w-96 md:h-96">
          {/* SVG Container */}
          <div
            ref={svgContainerRef}
            className="w-full h-full"
            dangerouslySetInnerHTML={{ __html: svgContent }}
            style={{
              opacity: 0,
              willChange: 'opacity, transform',
              transform: 'translateZ(0)', // Force GPU acceleration
            }}
          />
        </div>
      </div>
    </div>
  );
}
