'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';

// Lazy load components
const ContactHero = dynamic(() => import('@/components/contact/ContactComponents').then(mod => ({ default: mod.ContactHero })), {
  ssr: false,
  loading: () => <div className="h-screen" />
});

const ContactInfo = dynamic(() => import('@/components/contact/ContactComponents').then(mod => ({ default: mod.ContactInfo })), {
  ssr: false,
  loading: () => <div className="h-64" />
});

const ContactForm = dynamic(() => import('@/components/contact/ContactComponents').then(mod => ({ default: mod.ContactForm })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

// Memoized map iframe component
const MapSection = React.memo(() => {
  const mapSrc = useMemo(() => 
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3806.452749440121!2d78.8377988!3d14.4670821!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bb373002cfcc90f%3A0x75c59bc3329a8a59!2sMS%20Tech%20Hive!5e0!3m2!1sen!2sin!4v1709192400000!5m2!1sen!2sin",
    []
  );

  return (
    <section className="px-2 sm:px-6 pb-12 sm:pb-24 lg:pb-32">
      <div className="max-w-7xl mx-auto">
        <div className="relative w-full h-[300px] sm:h-[400px] lg:h-[500px] rounded-xl sm:rounded-2xl lg:rounded-[3rem] overflow-hidden border border-border shadow-2xl group">
          <iframe
            src={mapSrc}
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="transition-all duration-1000"
            title="MS Tech Hive Location"
          />
          <div className="absolute inset-0 pointer-events-none border-[20px] border-background animate-pulse opacity-10" />
        </div>
      </div>
    </section>
  );
});

MapSection.displayName = 'MapSection';

// Memoized page component
const ContactPageContent = React.memo(() => {
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="min-h-screen bg-background"
    >
      <ContactHero />
      
      <section className="pb-12 sm:pb-32 px-2 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20">
          <div className="lg:col-span-4">
            <ContactInfo />
          </div>
          <div className="lg:col-span-8">
            <ContactForm />
          </div>
        </div>
      </section>
      <MapSection />
    </motion.main>
  );
});

ContactPageContent.displayName = 'ContactPageContent';

export default function ContactPage() {
  return <ContactPageContent />;
}
