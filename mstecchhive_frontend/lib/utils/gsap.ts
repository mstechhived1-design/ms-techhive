/**
 * Shared GSAP utilities to prevent duplicate plugin registrations
 * and optimize animation performance
 */

import React from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Export ScrollTrigger for use in components
export { ScrollTrigger };

let scrollTriggerRegistered = false;

/**
 * Register GSAP plugins once globally
 */
export function registerGSAPPlugins() {
  if (!scrollTriggerRegistered && typeof window !== 'undefined') {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
}

/**
 * Create optimized GSAP context with automatic cleanup
 */
export function createGSAPContext(
  scope: React.RefObject<HTMLElement> | HTMLElement | null,
  callback: () => void
) {
  if (typeof window === 'undefined') return () => {};
  
  registerGSAPPlugins();
  
  const ctx = gsap.context(callback, scope || undefined);
  return () => ctx.revert();
}

/**
 * GPU-friendly animation defaults
 */
export const gpuDefaults = {
  force3D: true,
  willChange: 'transform',
  transformOrigin: 'center center',
};

/**
 * Optimized scroll trigger defaults
 */
export const scrollDefaults = {
  once: true,
  markers: false,
  invalidateOnRefresh: true,
};

/**
 * Check if element is in viewport (for lazy loading)
 */
export function isInViewport(element: HTMLElement, threshold = 0.1): boolean {
  if (typeof window === 'undefined') return false;
  
  const rect = element.getBoundingClientRect();
  const windowHeight = window.innerHeight || document.documentElement.clientHeight;
  const windowWidth = window.innerWidth || document.documentElement.clientWidth;
  
  return (
    rect.top >= -windowHeight * threshold &&
    rect.left >= -windowWidth * threshold &&
    rect.bottom <= windowHeight * (1 + threshold) &&
    rect.right <= windowWidth * (1 + threshold)
  );
}

/**
 * Debounce function for scroll/resize events
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) & { cancel: () => void } {
  let timeout: NodeJS.Timeout | null = null;
  
  const debounced = function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null;
      func(...args);
    };
    
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  } as ((...args: Parameters<T>) => void) & { cancel: () => void };
  
  debounced.cancel = () => {
    if (timeout) {
      clearTimeout(timeout);
      timeout = null;
    }
  };
  
  return debounced;
}

/**
 * Preload animations by setting initial states and GPU acceleration hints
 * This prepares elements for smooth animations before they're triggered
 */
export function preloadAnimations(
  elements: HTMLElement[],
  initialStates: Record<string, any>[],
  options?: {
    willChange?: string;
    force3D?: boolean;
  }
): void {
  if (typeof window === 'undefined') return;

  elements.forEach((element, index) => {
    const initialState = initialStates[index] || {};
    const willChange = options?.willChange || 'transform, opacity';
    const force3D = options?.force3D !== false;

    // Set initial state with GSAP for consistency
    gsap.set(element, {
      ...initialState,
      force3D,
    });

    // Hint browser about upcoming animations
    element.style.willChange = willChange;
  });
}

/**
 * Batch preload images for faster loading
 */
export function preloadImages(urls: string[]): Promise<void[]> {
  if (typeof window === 'undefined') {
    return Promise.resolve([]);
  }

  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve();
          img.onerror = reject;
          img.src = url;
        })
    )
  );
}

