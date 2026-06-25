'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useTranslation, useBatchTranslation } from '@/hooks/useTranslation';

interface ProcessStep {
  step: string;
  name: string;
  desc: string;
}

interface ServiceProcessProps {
  steps: ProcessStep[];
}

export function ServiceProcess({ steps }: ServiceProcessProps) {
  // Translate section headers
  const sectionLabel = useTranslation('Proven Methodology', 'Proven Methodology');
  const sectionTitle = useTranslation('Our Strategic Execution', 'Our Strategic Execution');
  
  // Translate step names and descriptions
  const stepNames = useBatchTranslation(
    steps.map(s => s.name),
    steps.map(s => s.name)
  );
  const stepDescs = useBatchTranslation(
    steps.map(s => s.desc),
    steps.map(s => s.desc)
  );
  return (
    <section className="py-32 bg-foreground text-background dark:bg-zinc-950 dark:text-white rounded-[4rem] mx-4 md:mx-10 my-10 overflow-hidden">
      <div className="container mx-auto px-6">
        <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
           className="mb-24"
        >
          <span className="text-primary font-black tracking-[0.2em] uppercase text-xs mb-4 block">{sectionLabel.translatedText}</span>
          <h2 className="text-4xl md:text-6xl font-black tracking-tighter leading-none">
            {sectionTitle.translatedText.split(' ').slice(0, -1).join(' ')} <br /><span className="text-primary italic">{sectionTitle.translatedText.split(' ').slice(-1).join(' ')}</span>
          </h2>
        </motion.div>
        
        <div className="space-y-4">
          {steps.map((step, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2, duration: 1 }}
              className="group flex flex-col md:flex-row items-start md:items-center justify-between py-12 border-t border-background/10 hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center gap-12 md:w-1/2">
                <span className="text-6xl md:text-8xl font-black opacity-10 font-mono group-hover:opacity-40 transition-opacity">
                  {step.step}
                </span>
                <h4 className="text-2xl md:text-4xl font-black tracking-tight group-hover:translate-x-4 transition-transform duration-500">
                  {stepNames.translatedTexts[index]}
                </h4>
              </div>
              
              <div className="md:w-1/3 mt-6 md:mt-0">
                <p className="text-lg md:text-xl opacity-60 font-medium leading-relaxed group-hover:opacity-100 transition-opacity duration-500">
                  {stepDescs.translatedTexts[index]}
                </p>
              </div>
            </motion.div>
          ))}
          <div className="border-t border-background/10" />
        </div>
      </div>
    </section>
  );
}
