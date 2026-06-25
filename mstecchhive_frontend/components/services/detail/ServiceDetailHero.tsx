'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from '@/hooks/useTranslation';

interface ServiceDetailHeroProps {
  title: string;
  category: string;
  description: string;
}

export function ServiceDetailHero({ title, category, description }: ServiceDetailHeroProps) {
  const backButtonText = useTranslation('Back to Services', 'Back to Services');
  return (
    <section className="relative pt-40 pb-20 overflow-hidden bg-background">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full -z-10 overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            opacity: [0.3, 0.5, 0.3]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-20%] right-[-10%] w-[80%] h-[80%] bg-primary/20 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.3, 1],
            rotate: [0, -90, 0],
            opacity: [0.2, 0.4, 0.2]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[-10%] left-[-10%] w-[60%] h-[60%] bg-blue-600/10 rounded-full blur-[100px]" 
        />
      </div>
      
      <div className="container mx-auto px-6">
        <motion.div
           initial={{ opacity: 0, x: -20 }}
           animate={{ opacity: 1, x: 0 }}
           transition={{ duration: 0.8 }}
        >
          <Link 
            href="/services" 
            className="inline-flex items-center gap-3 text-primary/60 hover:text-primary mb-16 font-bold tracking-widest uppercase text-xs transition-all group"
          >
            <div className="w-8 h-8 rounded-full border border-primary/20 flex items-center justify-center group-hover:border-primary transition-colors">
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
            </div>
            {backButtonText.translatedText}
          </Link>
        </motion.div>
        
        <div className="max-w-5xl">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px w-12 bg-primary/50" />
              <span className="text-primary font-black tracking-[0.3em] uppercase text-xs flex items-center gap-2">
                {category}
              </span>
            </div>
            
            <h1 className="text-5xl md:text-8xl font-black mb-12 leading-[0.9] tracking-tighter text-foreground filter drop-shadow-sm">
              {title.split(' ').map((word, i) => (
                <span key={i} className="inline-block mr-4 last:mr-0">
                  {word}
                </span>
              ))}
            </h1>
            
            <p className="text-2xl md:text-4xl text-muted-foreground leading-tight max-w-3xl font-medium tracking-tight">
              {description}
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
