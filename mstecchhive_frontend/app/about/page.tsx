'use client';

import React, { Suspense, lazy } from 'react';
import { motion } from 'framer-motion';
import dynamic from 'next/dynamic';

// Lazy load heavy animated components
const AboutHero = dynamic(() => import('@/components/about/AboutHero').then(mod => ({ default: mod.AboutHero })), {
  ssr: false,
  loading: () => <div className="min-h-screen" />
});

const AboutStats = dynamic(() => import('@/components/about/AboutStats').then(mod => ({ default: mod.AboutStats })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const AboutMissionVision = dynamic(() => import('@/components/about/AboutMissionVision').then(mod => ({ default: mod.AboutMissionVision })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const AboutValues = dynamic(() => import('@/components/about/AboutValues').then(mod => ({ default: mod.AboutValues })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const AboutStory = dynamic(() => import('@/components/about/AboutStory').then(mod => ({ default: mod.AboutStory })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

const CTASection = dynamic(() => import('@/components/home/CTASection').then(mod => ({ default: mod.CTASection })), {
  ssr: false,
});

// Memoized page wrapper to prevent unnecessary re-renders
const PageWrapper = React.memo(() => (
  <motion.main
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.3 }}
    className="min-h-screen bg-background"
  >
    <AboutHero />
    <AboutStats />
    <AboutMissionVision />
    <AboutValues />
    <AboutStory />
    <div className="py-8 sm:py-16 lg:py-20">
      <CTASection />
    </div>
  </motion.main>
));

PageWrapper.displayName = 'AboutPage';

export default function AboutPage() {
  return <PageWrapper />;
}
