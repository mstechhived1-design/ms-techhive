'use client';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';

// Lazy load heavy components
const HeroSection = dynamic(() => import('@/components/home/HeroSection').then(mod => ({ default: mod.HeroSection })), {
  ssr: false,
  loading: () => <div className="min-h-screen" />
});

const ServicesStatsGrid = dynamic(() => import('@/components/home/ServicesStatsGrid').then(mod => ({ default: mod.ServicesStatsGrid })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const WhyChooseUs = dynamic(() => import('@/components/home/WhyChooseUs').then(mod => ({ default: mod.WhyChooseUs })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const TeamSection = dynamic(() => import('@/components/home/TeamSection').then(mod => ({ default: mod.TeamSection })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const IndustriesSection = dynamic(() => import('@/components/home/IndustriesSection').then(mod => ({ default: mod.IndustriesSection })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const ProjectsSection = dynamic(() => import('@/components/home/ProjectsSection').then(mod => ({ default: mod.ProjectsSection })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const CTASection = dynamic(() => import('@/components/home/CTASection').then(mod => ({ default: mod.CTASection })), {
  ssr: false,
});

// Memoized page component
const HomePageContent = React.memo(() => {
  const router = useRouter();

  // Allow logged-in users to still view the landing page without being forced to the dashboard.
  // Auto-redirects now only happen on the specific login pages (e.g. /mstechhive/login, /tracker/login).

  return (
    <main className="min-h-screen bg-background selection:bg-primary selection:text-primary-foreground">
      <HeroSection />
      <ServicesStatsGrid />
      <WhyChooseUs />
      <TeamSection />
      <IndustriesSection />
      <ProjectsSection />
      <CTASection />
    </main>
  );
});

HomePageContent.displayName = 'HomePageContent';

export default function HomePage() {
  return <HomePageContent />;
}
