'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation, useBatchTranslation } from '@/hooks/useTranslation';
import { gsap } from 'gsap';
import Image from 'next/image';
import { ArrowRight, ChevronRight } from 'lucide-react';
import industriesData from '@/data/industries.json';
import Link from 'next/link';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

export const CinematicIndustries = React.memo(() => {
  const { language } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);

  // Preload: Set elements to visible state immediately (no animations)
  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    const sections = containerRef.current.querySelectorAll('.industry-section') as NodeListOf<HTMLElement>;
    
    sections.forEach((section) => {
      const content = section.querySelector('.industry-content') as HTMLElement;
      const number = section.querySelector('.industry-number') as HTMLElement;
      const image = section.querySelector('.industry-image') as HTMLElement;

      // Set to visible state immediately
      if (content) {
        gsap.set(content, {
          opacity: 1,
          x: 0,
          force3D: true,
        });
      }

      if (number) {
        gsap.set(number, {
          scale: 1,
          opacity: 1,
          force3D: true,
        });
      }

      // Preload image transforms
      if (image) {
        image.style.willChange = 'transform';
        gsap.set(image, { force3D: true });
      }
    });
  }, []);

  return (
    <section ref={containerRef} className="bg-background pb-12 sm:pb-40">
      {industriesData.map((industry, index) => {
        const isEven = index % 2 === 0;

        return (
          <div 
            key={industry.id}
            className="industry-section relative min-h-[80vh] flex items-center py-12 sm:py-20 overflow-hidden"
          >
            <div className={`container mx-auto px-2 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center ${isEven ? '' : 'lg:flex-row-reverse'}`}>
              
              {/* Image Column */}
              <div className={`lg:col-span-7 relative ${isEven ? 'lg:order-1' : 'lg:order-2'}`}>
                <div className="image-wrapper relative aspect-video lg:aspect-16/10 rounded-[3rem] overflow-hidden shadow-[0_40px_80px_-15px_rgba(0,0,0,0.4)] bg-zinc-900">
                  <Image 
                    src={industry.image}
                    alt={industry.title}
                    fill
                    className="industry-image object-cover"
                    priority={true} // Preload all images
                    sizes="(max-width: 768px) 100vw, 800px"
                    style={{ willChange: 'transform' }}
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-40" />
                  
                  {/* Floating Number */}
                  <div className="industry-number absolute bottom-8 right-8 w-16 h-16 bg-white/10 backdrop-blur-3xl rounded-2xl border border-white/20 flex items-center justify-center text-2xl font-black text-white z-20">
                    {(index + 1).toString().padStart(2, '0')}
                  </div>
                </div>
                
                {/* Visual Flair */}
                <div className={`absolute -z-10 w-64 h-64 blur-[100px] rounded-full opacity-20 ${isEven ? '-top-10 -left-10 bg-primary/40' : '-bottom-10 -right-10 bg-blue-500/40'}`} />
              </div>

              {/* Content Column */}
              <div 
                className={`lg:col-span-5 industry-content ${isEven ? 'lg:order-2 lg:pl-12' : 'lg:order-1 lg:pr-12'}`}
                style={{ willChange: 'transform, opacity' }}
              >
                <div className="space-y-8">
                  <IndustryTitle title={industry.title} />
                  
                  <IndustryDescription description={industry.description} />

                  <IndustryFeatures features={industry.features} />

                  <div className="pt-8">
                    <IndustryButton />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
});

CinematicIndustries.displayName = 'CinematicIndustries';

// Component to translate industry title
function IndustryTitle({ title }: { title: string }) {
  const { translatedText } = useTranslation(title, title);
  
  return (
    <h2 className="text-3xl sm:text-5xl md:text-7xl font-black tracking-tighter text-foreground leading-none">
      {translatedText}
    </h2>
  );
}

// Component to translate industry description
function IndustryDescription({ description }: { description: string }) {
  const { translatedText } = useTranslation(description, description);
  
  return (
    <p className="text-lg md:text-xl text-muted-foreground font-medium leading-relaxed tracking-tight border-l-4 border-primary/20 pl-6">
      {translatedText}
    </p>
  );
}

// Component to translate button text
function IndustryButton({ href = '/contact' }: { href?: string }) {
  const { translatedText } = useTranslation('Explore Case Study', 'Explore Case Study');
  
  return (
    <Link href={href}>
      <button className="group/btn relative inline-flex items-center gap-4 px-8 py-4 bg-foreground text-background rounded-full font-black text-xs uppercase tracking-widest hover:scale-105 transition-all duration-300 shadow-xl overflow-hidden">
        <span className="relative z-10">{translatedText}</span>
        <ChevronRight size={16} className="relative z-10 transition-transform group-hover/btn:translate-x-1" />
        <div className="absolute inset-x-0 bottom-0 h-0 bg-primary group-hover/btn:h-full transition-all duration-300 z-0 opacity-10" />
      </button>
    </Link>
  );
}

// Component to translate industry features
function IndustryFeatures({ features }: { features: string[] }) {
  const { translatedTexts } = useBatchTranslation(features, features);
  
  return (
    <div className="grid grid-cols-2 gap-4">
      {translatedTexts.map((feature, i) => (
        <div key={i} className="flex items-center gap-3 group/item">
          <div className="w-2 h-2 rounded-full bg-primary/40 group-hover/item:scale-150 group-hover/item:bg-primary transition-all duration-300" />
          <span className="text-xs font-bold tracking-tight text-muted-foreground group-hover/item:text-foreground transition-colors">
            {feature}
          </span>
        </div>
      ))}
    </div>
  );
}
