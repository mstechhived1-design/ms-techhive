'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { useLanguage } from '@/contexts/LanguageContext';

interface NavItem {
  label: string;
  href: string;
  ariaLabel?: string;
}

interface PillNavProps {
  logo?: string;
  logoAlt?: string;
  items: NavItem[];
  className?: string;
  ease?: string;
  baseColor?: string;
  pillColor?: string;
  hoveredPillTextColor?: string;
  pillTextColor?: string;
  onMobileMenuClick?: () => void;
  initialLoadAnimation?: boolean;
  showThemeToggle?: boolean;
  showLanguageToggle?: boolean;
  themeToggle?: React.ReactNode;
  languageToggle?: React.ReactNode;
}

const PillNav: React.FC<PillNavProps> = ({
  logo = '/logo/tortoise.svg',
  logoAlt = 'Logo',
  items,
  className = '',
  ease = 'power3.out',
  baseColor = '#1a1a1a', 
  pillColor = '#FCD34D',     // Gold
  hoveredPillTextColor = '#FFFFFF', 
  pillTextColor = '#000000', // Black text on Gold pill
  onMobileMenuClick,
  initialLoadAnimation = true,
  showThemeToggle = true,
  showLanguageToggle = true,
  themeToggle,
  languageToggle
}) => {
  const { t } = useLanguage();
  const resolvedPillTextColor = pillTextColor;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only rendering translated content after mount
  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 0);
    return () => clearTimeout(timer);
  }, []);

  // Use explicit HTML element types for refs
  const circleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tlRefs = useRef<(gsap.core.Timeline | null)[]>([]);
  const activeTweenRefs = useRef<(gsap.core.Tween | null)[]>([]);
  
  const logoImgRef = useRef<HTMLImageElement>(null);
  const logoTweenRef = useRef<gsap.core.Tween | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const navItemsRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLAnchorElement | null>(null);

  const pathname = usePathname();

  useEffect(() => {
    const layout = () => {
      // Reset refs array length to match items
      circleRefs.current = circleRefs.current.slice(0, items.length);

      circleRefs.current.forEach((circle) => {
        if (!circle?.parentElement) return;

        const pill = circle.parentElement;
        const rect = pill.getBoundingClientRect();
        const { width: w, height: h } = rect;
        
        // Avoiding division by zero
        if (h === 0) return;

        const R = ((w * w) / 4 + h * h) / (2 * h);
        const D = Math.ceil(2 * R) + 2;
        // delta calc
        const val = R * R - (w * w) / 4;
        const delta = Math.ceil(R - Math.sqrt(Math.max(0, val))) + 1;
        const originY = D - delta;

        circle.style.width = `${D}px`;
        circle.style.height = `${D}px`;
        circle.style.bottom = `-${delta}px`;

        gsap.set(circle, {
          xPercent: -50,
          scale: 0,
          transformOrigin: `50% ${originY}px`
        });

        const label = pill.querySelector('.pill-label');
        const white = pill.querySelector('.pill-label-hover');

        if (label) gsap.set(label, { y: 0 });
        if (white) gsap.set(white, { y: h + 12, opacity: 0 });

        const index = circleRefs.current.indexOf(circle);
        if (index === -1) return;

        tlRefs.current[index]?.kill();
        const tl = gsap.timeline({ paused: true });

        tl.to(circle, { scale: 1.2, xPercent: -50, duration: 2, ease, overwrite: 'auto' }, 0);

        if (label) {
          tl.to(label, { y: -(h + 8), duration: 2, ease, overwrite: 'auto' }, 0);
        }

        if (white) {
          gsap.set(white, { y: Math.ceil(h + 100), opacity: 0 });
          tl.to(white, { y: 0, opacity: 1, duration: 2, ease, overwrite: 'auto' }, 0);
        }

        tlRefs.current[index] = tl;
      });
    };

    // Delay layout slightly to ensure DOM is ready/fonts loaded
    const timer = setTimeout(layout, 100);

    const onResize = () => layout();
    window.addEventListener('resize', onResize);

    if (document.fonts?.ready) {
      document.fonts.ready.then(layout).catch(() => {});
    }

    const menu = mobileMenuRef.current;
    if (menu) {
      gsap.set(menu, { visibility: 'hidden', opacity: 0, scaleY: 1, y: 0 });
    }

    if (initialLoadAnimation) {
      const navItems = navItemsRef.current;

      if (navItems) {
        gsap.set(navItems, { width: 0, overflow: 'hidden' });
        gsap.to(navItems, {
          width: 'auto',
          duration: 0.6,
          ease,
        });
      }
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', onResize);
    };
  }, [items, ease, initialLoadAnimation]);

  const handleEnter = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(tl.duration(), {
      duration: 0.3,
      ease,
      overwrite: 'auto',
    });
  };

  const handleLeave = (i: number) => {
    const tl = tlRefs.current[i];
    if (!tl) return;
    activeTweenRefs.current[i]?.kill();
    activeTweenRefs.current[i] = tl.tweenTo(0, {
      duration: 0.2,
      ease,
      overwrite: 'auto',
    });
  };

  const handleLogoEnter = () => {
    const img = logoImgRef.current;
    if (!img) return;
    logoTweenRef.current?.kill();
    gsap.set(img, { rotate: 0 });
    logoTweenRef.current = gsap.to(img, {
      rotate: 360,
      duration: 0.2,
      ease,
      overwrite: 'auto'
    });
  };

  const toggleMobileMenu = () => {
    const newState = !isMobileMenuOpen;
    setIsMobileMenuOpen(newState);

    const hamburger = hamburgerRef.current;
    const menu = mobileMenuRef.current;

    if (hamburger) {
      const lines = hamburger.querySelectorAll('.hamburger-line');
      if (newState) {
        gsap.to(lines[0], { rotation: 45, y: 3, duration: 0.3, ease });
        gsap.to(lines[1], { rotation: -45, y: -3, duration: 0.3, ease });
      } else {
        gsap.to(lines[0], { rotation: 0, y: 0, duration: 0.3, ease });
        gsap.to(lines[1], { rotation: 0, y: 0, duration: 0.3, ease });
      }
    }

    if (menu) {
      if (newState) {
        gsap.set(menu, { visibility: 'visible' });
        gsap.fromTo(
          menu,
          { opacity: 0, y: 10, scaleY: 1 },
          {
            opacity: 1,
            y: 0,
            scaleY: 1,
            duration: 0.3,
            ease,
            transformOrigin: 'top center',
          }
        );
      } else {
        gsap.to(menu, {
          opacity: 0,
          y: 10,
          scaleY: 1,
          duration: 0.2,
          ease,
          transformOrigin: 'top center',
          onComplete: () => {
            gsap.set(menu, { visibility: 'hidden' });
          }
        });
      }
    }

    onMobileMenuClick?.();
  };

  const isExternalLink = (href: string) =>
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('//') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#');

  const isRouterLink = (href: string) => href && !isExternalLink(href);

  // CSS variables mapped to style prop with fluid typography and sizing
  const cssVars = {
    '--base': baseColor,
    '--pill-bg': pillColor,
    '--hover-text': hoveredPillTextColor,
    '--pill-text': resolvedPillTextColor,
    '--nav-h': 'clamp(36px, 5vw, 42px)', 
    '--logo': 'clamp(36px, 5vw, 42px)', 
    '--pill-pad-x': 'clamp(12px, 2vw, 20px)',
    '--pill-gap': 'clamp(4px, 1vw, 8px)'
  } as React.CSSProperties;

  return (
    <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 ${className}`}>
      <nav
        className="flex items-center gap-2 sm:gap-4 rounded-full p-1 shadow-2xl min-w-[280px] sm:min-w-[340px] md:min-w-[700px] justify-between px-2 sm:px-3"
        aria-label="Primary"
        style={{
            ...cssVars,
            background: '#1a1a1a', // Vivid dark background
        }}
      >
        {/* Logo Section */}
        <Link
          href="/"
          aria-label="Home"
          role="menuitem"
          ref={(el) => { if (el) logoRef.current = el; }}
          className="relative rounded-full flex items-center justify-center overflow-hidden shrink-0"
          style={{
            width: 'var(--logo)',
            height: 'var(--logo)',
            background: '#000'
          }}
        >
          {logo ? (
            <Image src={logo} alt={logoAlt} ref={logoImgRef} fill sizes="42px" className="object-cover block" />
          ) : (
            <div className="text-[10px] text-white font-bold">MS</div>
          )}
        </Link>

        {/* Brand Name Text */}
        <div className="hidden lg:block pr-3 border-r border-white/10">
          <span className="text-[#FCD34D] font-bold text-[16px] tracking-[2px] uppercase whitespace-nowrap" suppressHydrationWarning>
            {mounted ? t('branding') : 'MS TECH HIVE'}
          </span>
        </div>

        {/* Desktop Menu */}
        <div
          ref={navItemsRef}
          className="relative items-center rounded-full hidden md:flex flex-1"
          style={{
            height: 'var(--nav-h)',
           // background is inherited or transparent since wrapper has it
          }}
        >
          <ul
            role="menubar"
            className="list-none flex items-center m-0 p-0 h-full"
            style={{ gap: 'var(--pill-gap)' }}
          >
            {items.map((item, i) => {
              const isActive = pathname === item.href;

              const pillStyle = {
                background: isActive ? 'var(--pill-bg, #fff)' : 'transparent',
                color: isActive ? 'var(--pill-text, var(--base, #000))' : '#fff',
                paddingLeft: 'var(--pill-pad-x)',
                paddingRight: 'var(--pill-pad-x)'
              };

              const PillContent = (
                <>
                  <span
                    className="hover-circle absolute left-1/2 bottom-0 rounded-full z-1 block pointer-events-none"
                    style={{
                      background: '#000', // Hover circle becomes black
                      willChange: 'transform'
                    }}
                    aria-hidden="true"
                    ref={(el) => {
                       circleRefs.current[i] = el;
                    }}
                  />
                  <span className="label-stack relative inline-block leading-none z-2">
                    <span
                      className="pill-label relative z-2 inline-block leading-none"
                      style={{ willChange: 'transform' }}
                    >
                      {item.label}
                    </span>
                    <span
                      className="pill-label-hover absolute left-0 top-0 z-3 inline-block"
                      style={{
                        color: 'var(--hover-text, #000)', // Use hover text color (Black) on top of Gold
                        willChange: 'transform, opacity'
                      }}
                      aria-hidden="true"
                    >
                      {item.label}
                    </span>
                  </span>
                  {isActive && (
                    <span
                      className="absolute left-1/2 -bottom-[6px] -translate-x-1/2 w-1 h-1 rounded-full z-4"
                      style={{ background: 'var(--pill-text, #fff)' }}
                      aria-hidden="true"
                    />
                  )}
                </>
              );

              const basePillClasses =
                'relative overflow-hidden inline-flex items-center justify-center h-full no-underline rounded-full box-border font-bold text-[14px] leading-[0] uppercase tracking-[0.5px] whitespace-nowrap cursor-pointer px-0 [will-change:transform]';

              return (
                <li key={item.href} role="none" className="flex h-full items-center">
                  {isRouterLink(item.href) ? (
                    <Link
                      href={item.href}
                      role="menuitem"
                      className={basePillClasses}
                      style={{...pillStyle, height: '100%'}} // Ensure full height
                      aria-label={item.ariaLabel || item.label}
                      onMouseEnter={() => handleEnter(i)}
                      onMouseLeave={() => handleLeave(i)}
                    >
                      {PillContent}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      role="menuitem"
                      className={basePillClasses}
                      style={{...pillStyle, height: '100%'}}
                      aria-label={item.ariaLabel || item.label}
                      onMouseEnter={() => handleEnter(i)}
                      onMouseLeave={() => handleLeave(i)}
                    >
                      {PillContent}
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Theme & Language Toggles - Desktop */}
        {(showThemeToggle || showLanguageToggle) && (
          <div className="hidden md:flex items-center gap-2 ml-2 pl-2 border-l border-white/10">
            {showLanguageToggle && (
              <div className="flex items-center">
                {languageToggle || null}
              </div>
            )}
            {showThemeToggle && (
              <div className="flex items-center">
                {themeToggle || null}
              </div>
            )}
          </div>
        )}

        {/* Mobile Hamburger */}
        <button
          ref={hamburgerRef}
          onClick={toggleMobileMenu}
          aria-label="Toggle menu"
          aria-expanded={isMobileMenuOpen}
          className="md:hidden rounded-full border-0 flex flex-col items-center justify-center gap-1 cursor-pointer p-0 relative"
          style={{
            width: 'var(--nav-h)',
            height: 'var(--nav-h)',
            background: 'var(--base, #000)'
          }}
        >
          <span
            className="hamburger-line w-4 h-0.5 rounded origin-center transition-all duration-75 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
            style={{ background: 'var(--pill-bg, #fff)' }}
          />
          <span
            className="hamburger-line w-4 h-0.5 rounded origin-center transition-all duration-75 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
            style={{ background: 'var(--pill-bg, #fff)' }}
          />
        </button>
      </nav>

      {/* Mobile Menu Dropdown */}
      <div
        ref={mobileMenuRef}
        className="md:hidden absolute left-4 right-4 rounded-[27px] shadow-[0_8px_32px_rgba(0,0,0,0.12)] z-40 origin-top"
        style={{
          ...cssVars,
          top: 'calc(var(--nav-h) + 12px)',
          background: 'var(--base, #1a1a1a)'
        }}
      >
        <ul className="list-none m-0 p-[3px] flex flex-col gap-[3px]">
          {items.map((item) => {
            const isActive = pathname === item.href;
            const defaultStyle = {
              background: isActive ? 'var(--pill-bg, #fff)' : 'transparent',
              color: isActive ? 'var(--pill-text, #000)' : '#fff'
            };
            
            // Inline hover handlers for mobile simplified
            // or just rely on CSS
            
            const linkClasses =
              'block py-3 px-4 text-[16px] font-medium rounded-[50px] transition-all duration-200 ease-[cubic-bezier(0.25,0.1,0.25,1)] hover:opacity-80';

            return (
              <li key={item.href}>
                {isRouterLink(item.href) ? (
                  <Link
                    href={item.href}
                    className={linkClasses}
                    style={defaultStyle}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    href={item.href}
                    className={linkClasses}
                    style={defaultStyle}
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.label}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        
        {/* Theme & Language Toggles - Mobile */}
        {(showThemeToggle || showLanguageToggle) && (
          <div className="flex items-center justify-center gap-3 p-4 border-t border-white/10 mt-2">
            {showLanguageToggle && (
              <div className="flex items-center">
                {languageToggle || null}
              </div>
            )}
            {showThemeToggle && (
              <div className="flex items-center">
                {themeToggle || null}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PillNav;
