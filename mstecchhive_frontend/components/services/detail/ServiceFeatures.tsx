'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Shield, Zap, TrendingUp, Globe, Cpu, Star } from 'lucide-react';
import { useTranslation, useBatchTranslation } from '@/hooks/useTranslation';

interface Feature {
  title: string;
  desc: string;
}

interface ServiceFeaturesProps {
  features: Feature[];
}

const icons = [Zap, Shield, TrendingUp, Cpu, Globe, Star];

export function ServiceFeatures({ features }: ServiceFeaturesProps) {
  // Translate section headers
  const sectionLabel = useTranslation('Key Advantages', 'Key Advantages');
  const sectionTitle = useTranslation('Elevating Your Business Potential', 'Elevating Your Business Potential');
  
  // Translate all feature titles and descriptions
  const featureTitles = useBatchTranslation(
    features.map(f => f.title),
    features.map(f => f.title)
  );
  const featureDescs = useBatchTranslation(
    features.map(f => f.desc),
    features.map(f => f.desc)
  );
  return (
    <section className="py-32 relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-20"
        >
          <span className="text-primary font-black tracking-[0.2em] uppercase text-xs mb-4 block">{sectionLabel.translatedText}</span>
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter">
            {sectionTitle.translatedText.split(' ').slice(0, -2).join(' ')} <span className="text-primary">{sectionTitle.translatedText.split(' ').slice(-2).join(' ')}</span>
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = icons[index % icons.length];
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.8 }}
                className="group relative p-10 rounded-[2.5rem] bg-background border border-border/50 hover:border-primary/50 transition-all duration-500 overflow-hidden"
              >
                {/* Hover Background Effect */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                <div className="relative z-10">
                  <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center text-primary mb-8 group-hover:scale-110 group-hover:bg-primary group-hover:text-background transition-all duration-500">
                    <Icon className="w-7 h-7" />
                  </div>
                  <h3 className="text-2xl font-bold mb-4 tracking-tight group-hover:text-primary transition-colors">{featureTitles.translatedTexts[index]}</h3>
                  <p className="text-muted-foreground leading-relaxed group-hover:text-foreground transition-colors duration-500">
                    {featureDescs.translatedTexts[index]}
                  </p>
                </div>

                {/* Decorative Accent */}
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <Icon className="w-20 h-20" />
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
