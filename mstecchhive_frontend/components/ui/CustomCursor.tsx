'use client';

import React, { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function CustomCursor() {
  const blobRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const blob = blobRef.current;
    if (!blob) return;

    // Movement smoothing
    const blobXSet = gsap.quickSetter(blob, "x", "px");
    const blobYSet = gsap.quickSetter(blob, "y", "px");

    const mouse = { x: 0, y: 0 };
    const blobPos = { x: 0, y: 0 };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const update = () => {
      // Elegant smoothing
      blobPos.x += (mouse.x - blobPos.x) * 0.15;
      blobPos.y += (mouse.y - blobPos.y) * 0.15;

      blobXSet(blobPos.x);
      blobYSet(blobPos.y);

      requestAnimationFrame(update);
    };

    const anim = requestAnimationFrame(update);

    // Hover effects for interactive elements
    const handleMouseEnter = () => {
      gsap.to(blob, { scale: 1.8, duration: 0.3, ease: "power2.out" });
    };
    const handleMouseLeave = () => {
      gsap.to(blob, { scale: 1, duration: 0.3, ease: "power2.out" });
    };

    const interactiveElements = document.querySelectorAll('a, button, [role="button"], .cursor-pointer');
    interactiveElements.forEach(el => {
      el.addEventListener('mouseenter', handleMouseEnter);
      el.addEventListener('mouseleave', handleMouseLeave);
    });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(anim);
      interactiveElements.forEach(el => {
        el.removeEventListener('mouseenter', handleMouseEnter);
        el.removeEventListener('mouseleave', handleMouseLeave);
      });
    };
  }, []);

  return (
    <div 
      ref={blobRef}
      className="fixed top-0 left-0 w-10 h-10 rounded-full pointer-events-none z-100 -translate-x-1/2 -translate-y-1/2 mix-blend-difference bg-white"
      style={{ 
        willChange: 'transform',
      }}
    />
  );
}
