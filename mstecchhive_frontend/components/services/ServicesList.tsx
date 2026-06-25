'use client';

import React, { useEffect, useRef, useMemo } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation, useBatchTranslation } from '@/hooks/useTranslation';
import gsap from 'gsap';
import { 
  Palette, 
  Megaphone, 
  Settings, 
  BarChart3, 
  Server, 
  MonitorPlay,
  ArrowRight,
  Plus,
  ChevronRight
} from 'lucide-react';
import Link from 'next/link';
import servicesData from '@/data/servicesdata.json';
import { createGSAPContext, gpuDefaults, ScrollTrigger } from '@/lib/utils/gsap';

// Group services by category
const groupedServices = servicesData.reduce<Record<string, { slug: string; title: string; desc: string }[]>>((acc, service) => {
  const category = service.category;
  if (!acc[category]) {
    acc[category] = [];
  }
  acc[category].push({
    slug: service.slug,
    title: service.title,
    desc: service.shortDesc
  });
  return acc;
}, {});

const categoryConfig: Record<string, { id: string; icon: React.ReactElement; color: string }> = {
  'designBranding': {
    id: 'design',
    icon: <Palette size={32} />,
    color: '#EC4899' // rose-500
  },
  'marketingAds': {
    id: 'marketing',
    icon: <Megaphone size={32} />,
    color: '#3B82F6' // blue-500
  },
  'automation': {
    id: 'automation',
    icon: <Settings size={32} />,
    color: '#D4AF37' // gold
  },
  'analytics': {
    id: 'analytics',
    icon: <BarChart3 size={32} />,
    color: '#10B981' // emerald-500
  },
  'devHosting': {
    id: 'dev',
    icon: <Server size={32} />,
    color: '#8B5CF6' // violet-500
  },
  'onboarding': {
    id: 'onboarding',
    icon: <MonitorPlay size={32} />,
    color: '#F97316' // orange-500
  }
};

const servicesDisplayData = Object.keys(groupedServices).map(category => ({
  ...categoryConfig[category],
  category: category,
  services: groupedServices[category]
}));

export default function ServicesList() {
  const { t } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Translate category descriptions
  const categoryDesc = useTranslation(
    "Strategic solutions to elevate your brand's digital presence and operational efficiency.",
    "Strategic solutions to elevate your brand's digital presence and operational efficiency."
  );
  
  // Translate CTA text
  const ctaTitle = useTranslation('Ready to Accelerate?', 'Ready to Accelerate?');
  const ctaButton = useTranslation('Get in Touch', 'Get in Touch');

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set elements to visible state immediately (no animations)
    const sections = containerRef.current.querySelectorAll('.service-section') as NodeListOf<HTMLElement>;
    sections.forEach((section) => {
      const title = section.querySelector('.section-title') as HTMLElement;
      const items = section.querySelectorAll('.service-item') as NodeListOf<HTMLElement>;
      const line = section.querySelector('.section-line') as HTMLElement;

      if (title) {
        gsap.set(title, {
          opacity: 1,
          y: 0,
          force3D: true,
        });
      }

      if (line) {
        gsap.set(line, {
          scaleX: 1,
          force3D: true,
        });
      }

      items.forEach((item) => {
        gsap.set(item, {
          opacity: 1,
          x: 0,
          force3D: true,
        });
      });
    });
  }, []);

  return (
    <div ref={containerRef} className="pb-12 sm:pb-40 relative">
      {/* Dynamic Background Indicator (GSAP controlled element could go here) */}
      
      <div className="container mx-auto px-2 sm:px-6 max-w-7xl">
        {servicesDisplayData.map((category, index) => (
          <section 
            key={category.id} 
            className="service-section mb-20 md:mb-32 relative"
          >
            <div className="flex flex-col md:flex-row gap-12 md:gap-20 items-start">
              {/* Boundary Line */}
              <div className="absolute left-[33.333%] top-0 bottom-0 w-px bg-border/20 hidden md:block" />
              {/* Left Side: Category Header */}
              <div className="md:sticky md:top-32 w-full md:w-1/3">
                <div className="relative">
                  <div 
                    className="section-line h-1 w-24 mb-6 opacity-50"
                    style={{ backgroundColor: category.color }}
                  />
                  <div className="mb-6 inline-block" style={{ color: category.color }}>
                    {category.icon}
                  </div>
                  <h2 className="section-title text-3xl md:text-5xl font-black tracking-tighter leading-none mb-6 text-foreground">
                    {category.id.charAt(0).toUpperCase() + category.id.slice(1)}
                  </h2>
                  <p className="text-muted-foreground font-medium text-lg leading-relaxed mb-8 max-w-sm">
                    {categoryDesc.translatedText}
                  </p>
                </div>
              </div>

              {/* Right Side: Services List */}
              <div className="w-full md:w-2/3 space-y-12">
                {category.services.map((service, sIndex) => (
                  <ServiceItem 
                    key={sIndex}
                    service={service}
                    categoryId={category.id}
                    sIndex={sIndex}
                  />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Aesthetic CTA at bottom of list */}
      <div className="container mx-auto px-2 sm:px-6 text-center mt-12 sm:mt-20">
        <div className="p-8 sm:p-20 rounded-[2rem] sm:rounded-[4rem] bg-foreground text-background dark:bg-white dark:text-black overflow-hidden relative group animate-in fade-in zoom-in-95 duration-700">
          <div className="absolute top-0 right-0 p-12 opacity-10 group-hover:rotate-45 transition-transform duration-1000">
            <Plus size={200} />
          </div>
          <h2 className="text-3xl sm:text-5xl md:text-7xl font-black mb-8 relative z-10 leading-tight">
            {ctaTitle.translatedText}
          </h2>
          <button className="px-10 py-5 rounded-full bg-primary text-black font-bold text-xl hover:scale-110 transition-transform relative z-10">
            {ctaButton.translatedText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Component to translate service items
function ServiceItem({ service, categoryId, sIndex }: { service: { slug: string; title: string; desc: string }; categoryId: string; sIndex: number }) {
  const titleTranslation = useTranslation(service.title, service.title);
  const descTranslation = useTranslation(service.desc, service.desc);
  
  return (
    <div className="service-item group relative pb-12 border-b border-border/50 last:border-0">
      <div className="flex justify-between items-start gap-8">
        <div className="flex-1">
          <div className="flex items-center gap-4 mb-4">
            <span className="text-xs font-bold tracking-widest text-primary font-mono uppercase">
              /{categoryId.slice(0, 3)}-0{sIndex + 1}
            </span>
          </div>
          <Link href={`/services/${service.slug}`} className="block group/link">
            <h3 className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 tracking-tight group-hover/link:text-primary transition-colors duration-300 flex items-center gap-3">
              {titleTranslation.translatedText}
              <ChevronRight className="w-6 h-6 opacity-0 -translate-x-2 group-hover/link:opacity-100 group-hover/link:translate-x-0 transition-all" />
            </h3>
          </Link>
          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl transform transition-all duration-500 group-hover:text-foreground">
            {descTranslation.translatedText}
          </p>
        </div>
        
        <Link href={`/services/${service.slug}`} className="mt-2 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-x-4 group-hover:translate-x-0 hidden md:block">
          <div className="w-14 h-14 rounded-full border border-primary flex items-center justify-center text-primary hover:bg-primary hover:text-background transition-all">
            <ArrowRight className="w-6 h-6" />
          </div>
        </Link>
      </div>
      
      {/* Kinetic reveal element on hover */}
      <div className="absolute left-0 bottom-0 h-[2px] w-0 bg-primary group-hover:w-full transition-all duration-700 ease-expo" />
    </div>
  );
}
