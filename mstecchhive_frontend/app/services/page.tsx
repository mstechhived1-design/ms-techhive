'use client';

import React from 'react';
import ServicesHero from '@/components/services/ServicesHero';
import ServicesList from '@/components/services/ServicesList';

export default function ServicesPage() {
  return (
    <main className="min-h-screen pt-12 sm:pt-20 animate-in fade-in duration-500">
      {/* Section 1: Hero */}
      <ServicesHero />

      {/* Section 2: Services List */}
      <ServicesList />
    </main>
  );
}
