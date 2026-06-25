'use client';

import React, { useEffect, useRef, useState, memo } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { gsap } from 'gsap';
import { useLanguage } from '@/contexts/LanguageContext';

export const HeroSection = React.memo(() => {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const glowRefs = useRef<HTMLDivElement[]>([]);
  const logoBgRef = useRef<HTMLDivElement>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Check theme mode
  useEffect(() => {
    const checkTheme = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };

    checkTheme();

    // Watch for theme changes
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Load SVG logo for background and apply gold styling (lines only, no fill)
  useEffect(() => {
    fetch('/logo/tortoise-main copy.svg', { cache: 'force-cache' })
      .then((res) => res.text())
      .then((text) => {
        // Darker gold for light mode, standard gold for dark mode
        const goldColor = isDarkMode ? '#D4AF37' : '#B8941F';

        // Remove all fills and set only gold stroke
        const goldStyledSvg = text
          .replace(/fill="#[^"]*"/g, 'fill="none"')
          .replace(/fill-opacity="[^"]*"/g, '')
          .replace(/stroke="none"/g, `stroke="${goldColor}"`)
          .replace(/stroke-width="[^"]*"/g, 'stroke-width="2"');

        setSvgContent(goldStyledSvg);
      })
      .catch((err) => console.error('Failed to load SVG:', err));
  }, [isDarkMode]);

  // Apply animated stroke to logo paths
  useEffect(() => {
    if (!svgContent || !logoBgRef.current) return;

    // Check if dark mode is active
    const isDarkMode = document.documentElement.classList.contains('dark');
    // Darker gold for light mode, standard gold for dark mode
    const goldColor = isDarkMode ? '#D4AF37' : '#B8941F';

    const timeout = setTimeout(() => {
      const paths = logoBgRef.current?.querySelectorAll('path');

      if (paths && paths.length > 0) {
        paths.forEach((path, index) => {
          // Remove fill, keep only gold stroke lines
          path.setAttribute('fill', 'none');
          path.removeAttribute('fill-opacity');
          path.setAttribute('stroke', goldColor);
          path.setAttribute('stroke-width', '2');
          path.setAttribute('opacity', '1');

          // Prepare for stroke animation (radiating lines)
          const length = path.getTotalLength();
          if (length > 0) {
            path.style.strokeDasharray = `${length}`;
            path.style.strokeDashoffset = `${length}`;

            // Create timeline for animation with 2 second pause after each cycle
            const tl = gsap.timeline({ repeat: -1 });

            // Animate the radiating line effect
            tl.to(path, {
              strokeDashoffset: 0,
              duration: 2,
              ease: 'power1.inOut',
              delay: index * 0.05,
            })
              // Wait 2 seconds after cycle completes
              .to({}, { duration: 2 })
              // Reverse animation
              .to(path, {
                strokeDashoffset: length,
                duration: 2,
                ease: 'power1.inOut',
              });
          }
        });
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [svgContent]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out', duration: 1.2 } });

      // Make logo visible immediately (no entrance animation)
      if (logoBgRef.current) {
        gsap.set(logoBgRef.current, {
          opacity: 1,
          display: 'flex',
          scale: 1,
        });
      }

      // Set text to visible immediately (no entrance animation)
      if (leftRef.current) {
        Array.from(leftRef.current.children).forEach((child) => {
          gsap.set(child, {
            y: 0,
            opacity: 1,
            force3D: true,
          });
        });
      }

      // Artistic floating elements animation
      glowRefs.current.forEach((glow, i) => {
        gsap.to(glow, {
          x: 'random(-40, 40)',
          y: 'random(-40, 40)',
          rotation: 'random(-15, 15)',
          duration: 'random(10, 15)',
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: i * 0.5
        });
      });

    }, containerRef);

    return () => ctx.revert();
  }, [svgContent]);

  const formatTitle = (text: string) => {
    const lines = text.split('|').filter(Boolean).map(line => line.trim());

    return lines.slice(0, 2).map((line, i) => (
      <React.Fragment key={i}>
        <span
          className="inline-block"
          dangerouslySetInnerHTML={{
            __html: line.replace(/<gold>(.*?)<\/gold>/g, '<span style="color: #D4AF37;">$1</span>')
          }}
        />
        {i === 0 && <br />}
      </React.Fragment>
    ));
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full min-h-[65vh] sm:min-h-[90vh] flex items-center justify-center pt-20 sm:pt-28 lg:pt-32 pb-8 sm:pb-16 lg:pb-20 px-4 sm:px-6 overflow-hidden bg-background transition-colors duration-500"
    >
      {/* Logo Background with Gold Fill and Moving Shining Line */}
      {svgContent && (
        <div
          ref={logoBgRef}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          style={{
            zIndex: 0,
            transform: 'translateZ(0)',
            willChange: 'opacity, transform, filter',
          }}
        >
          <div
            className="w-full h-full max-w-7xl max-h-[95vh] flex items-center justify-center"
            dangerouslySetInnerHTML={{ __html: svgContent }}
            style={{
              filter: isDarkMode
                ? 'drop-shadow(0 0 15px rgba(212, 175, 55, 0.6))'
                : 'drop-shadow(0 0 15px rgba(184, 148, 31, 0.6))',
              opacity: 1,
            }}
          />
        </div>
      )}

      {/* Artistic Background Elements - Floating Glassmorphic Spheres */}
      <div
        ref={(el) => { if (el) glowRefs.current[0] = el; }}
        className="absolute top-[15%] left-[10%] z-0 w-[400px] h-[400px] bg-primary/10 blur-[100px] rounded-full pointer-events-none"
      />
      <div
        ref={(el) => { if (el) glowRefs.current[1] = el; }}
        className="absolute bottom-[20%] right-[15%] z-0 w-[500px] h-[500px] bg-primary/5 blur-[120px] rounded-full pointer-events-none"
      />
      <div
        ref={(el) => { if (el) glowRefs.current[2] = el; }}
        className="absolute top-[40%] right-[10%] z-0 w-[300px] h-[300px] bg-foreground/2 blur-[80px] rounded-full pointer-events-none"
      />

      {/* Decorative Grid Lines - Very Subtle */}
      <div className="absolute inset-0 z-0 opacity-[0.03] dark:opacity-[0.05] pointer-events-none"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)', backgroundSize: '40px 40px' }}
      />

      <div className="max-w-5xl w-full mx-auto text-center relative z-10">

        {/* Core Messaging Centered */}
        <div ref={leftRef} className="flex flex-col items-center">

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl xl:text-8xl font-black tracking-tight leading-none text-foreground mb-6 sm:mb-8 lg:mb-12 max-w-4xl px-2">
            {formatTitle(t('heroTitle'))}
          </h1>

          <p className="text-base sm:text-lg md:text-xl lg:text-2xl text-foreground/70 dark:text-foreground/80 max-w-2xl mb-8 sm:mb-10 lg:mb-14 leading-relaxed font-medium px-2">
            {t('heroSubtitle')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 w-full sm:w-auto">
            <Link
              href="/services"
              className="group relative inline-flex items-center justify-center gap-2 sm:gap-3 bg-foreground text-background px-8 sm:px-10 lg:px-12 py-3 sm:py-4 lg:py-5 rounded-full font-bold text-sm sm:text-base lg:text-lg transition-all hover:scale-105 hover:shadow-2xl hover:shadow-primary/20 active:scale-95 w-full sm:w-auto overflow-hidden"
            >
              <div className="absolute inset-0 bg-linear-to-r from-primary/0 via-white/10 to-primary/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              {t('exploreServices')}
              <ArrowRight size={18} className="sm:w-5 sm:h-5 lg:w-5 lg:h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/contact"
              className="group relative inline-flex items-center justify-center gap-2 sm:gap-3 bg-background border border-border text-foreground px-8 sm:px-10 lg:px-12 py-3 sm:py-4 lg:py-5 rounded-full font-bold text-sm sm:text-base lg:text-lg transition-all hover:bg-muted active:scale-95 w-full sm:w-auto"
            >
              {t('getStarted')}
            </Link>
          </div>
        </div>

      </div>
    </section>
  );
});

HeroSection.displayName = 'HeroSection';
