'use client';

import React from 'react';
import dynamic from 'next/dynamic';

// Lazy load components
const IndustriesHero = dynamic(() => import('@/components/industries/IndustriesHero').then(mod => ({ default: mod.IndustriesHero })), {
  ssr: false,
  loading: () => <div className="h-screen" />
});

const CinematicIndustries = dynamic(() => import('@/components/industries/CinematicIndustries').then(mod => ({ default: mod.CinematicIndustries })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const CTASection = dynamic(() => import('@/components/home/CTASection').then(mod => ({ default: mod.CTASection })), {
  ssr: false,
});

// Memoized page component
const IndustriesPageContent = React.memo(() => {
  return (
    <main className="min-h-screen bg-background animate-in fade-in duration-300">
      <IndustriesHero />
      <CinematicIndustries />
      <div className="py-8 sm:py-16 lg:py-20">
        <CTASection />
      </div>
    </main>
  );
});

IndustriesPageContent.displayName = 'IndustriesPageContent';

export default function IndustriesPage() {
  return <IndustriesPageContent />;
}
