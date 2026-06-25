'use client';

import React from 'react';
import { useParams, notFound } from 'next/navigation';
import Image from 'next/image';
import servicesData from '@/data/servicesdata.json';
import { ServiceDetailHero } from '@/components/services/detail/ServiceDetailHero';
import { ServiceFeatures } from '@/components/services/detail/ServiceFeatures';
import { ServiceProcess } from '@/components/services/detail/ServiceProcess';
import { CTASection } from '@/components/home/CTASection';
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation, useBatchTranslation } from '@/hooks/useTranslation';

export default function ServiceDetailPage() {
  const { slug } = useParams();
  const { t } = useLanguage();
  
  const service = servicesData.find(s => s.slug === slug);
  
  if (!service) {
    notFound();
  }
  
  // Translate service content
  const titleTranslation = useTranslation(service.title, service.title);
  const shortDescTranslation = useTranslation(service.shortDesc, service.shortDesc);
  const longDescTranslation = useTranslation(service.longDesc, service.longDesc);
  const sectionTitle = useTranslation('Transforming Visions into Digital Reality', 'Transforming Visions into Digital Reality');

  return (
    <main className="min-h-screen bg-background">
      {/* Hero Section */}
      <ServiceDetailHero 
        title={titleTranslation.translatedText}
        category={t(service.category)}
        description={shortDescTranslation.translatedText}
      />

      {/* Overview Section */}
      <section className="container mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-24 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-16 sm:h-20 lg:h-24 bg-gradient-to-b from-primary/50 to-transparent" />
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 sm:gap-16 lg:gap-20 items-center">
          <div className="animate-in fade-in slide-in-from-left-12 duration-800">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black tracking-tighter mb-6 sm:mb-8 leading-tight">
              {sectionTitle.translatedText.split(' ').slice(0, -2).join(' ')} <span className="text-primary">{sectionTitle.translatedText.split(' ').slice(-2).join(' ')}</span>
            </h2>
            <p className="text-base sm:text-lg lg:text-xl text-muted-foreground leading-relaxed mb-6 sm:mb-8">
              {longDescTranslation.translatedText}
            </p>
            <ServiceFeaturesTags features={service.features} />
          </div>

          <div className="relative animate-in fade-in zoom-in-90 duration-1000">
            <div className="aspect-square rounded-xl sm:rounded-2xl lg:rounded-[3rem] overflow-hidden bg-zinc-900 border border-border/50 shadow-2xl group">
              <Image
                src={service.image}
                alt={`${service.title} visualization`}
                fill
                className="object-cover group-hover:scale-110 transition-transform duration-1000"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
            </div>
            
            {/* Decortive elements */}
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-primary/20 rounded-full blur-3xl animate-pulse" />
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl animate-pulse delay-700" />
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <ServiceFeatures features={service.features} />
      
      {/* Process Section */}
      <ServiceProcess steps={service.process} />
      
      {/* CTA Section */}
      <div className="container mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-24">
        <CTASection />
      </div>
    </main>
  );
}

// Component to translate feature tags
function ServiceFeaturesTags({ features }: { features: Array<{ title: string; desc: string }> }) {
  const { translatedTexts } = useBatchTranslation(
    features.map(f => f.title),
    features.map(f => f.title)
  );
  
  return (
    <div className="flex flex-wrap gap-2 sm:gap-3 lg:gap-4">
      {translatedTexts.map((title, i) => (
        <span key={i} className="px-4 py-2 rounded-full bg-primary/5 border border-primary/10 text-primary text-sm font-semibold">
          {title}
        </span>
      ))}
    </div>
  );
}
