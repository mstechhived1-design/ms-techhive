'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  Code2, 
  Smartphone, 
  Cpu, 
  Users2, 
  Network,
  Award
} from 'lucide-react';
import Image from 'next/image';

export function TeamSection() {
  const { t } = useLanguage();

  const roles = [
    { icon: <Code2 className="w-5 h-5" />, label: "Web Developers" },
    { icon: <Smartphone className="w-5 h-5" />, label: "App Engineers" },
    { icon: <Cpu className="w-5 h-5" />, label: "AI Specialists" },
    { icon: <Network className="w-5 h-5" />, label: "Solution Architects" }
  ];

  return (
    <section className="w-full py-8 sm:py-32 px-4 sm:px-6 md:px-12 bg-background relative overflow-hidden">
      {/* Background visual elements */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-4xl max-h-4xl bg-primary/2 blur-[150px] rounded-full -z-10 pointer-events-none" />
      
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 lg:gap-20 items-center">
          
          {/* Left Side: Content */}
          <div className="lg:col-span-5 flex flex-col gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 font-bold text-[10px] text-primary uppercase tracking-[0.2em]">
                <Users2 size={14} />
                Meet the Collective
              </div>
              <h2 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter leading-tight text-foreground">
                {t('teamTitle')}
              </h2>
              <p className="text-muted-foreground text-lg md:text-xl font-medium leading-relaxed opacity-80">
                {t('teamSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {roles.map((role, idx) => (
                <div key={idx} className="flex items-center gap-3 p-4 rounded-2xl bg-card border border-border/50 shadow-sm hover:border-primary/30 transition-colors group">
                  <div className="p-2 rounded-lg bg-foreground/5 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
                    {role.icon}
                  </div>
                  <span className="text-sm font-bold tracking-tight text-foreground/80">{role.label}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 space-y-8">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Network size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-foreground mb-1">{t('teamSeamless')}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t('teamSeamlessDesc')}</p>
                </div>
              </div>
              
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Award size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-foreground mb-1">{t('teamReputed')}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{t('teamReputedDesc')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Visual Image area */}
          <div className="lg:col-span-7 relative">
            <div className="relative rounded-[3rem] overflow-hidden border border-border/50 shadow-2xl aspect-4/3 group bg-card">
              {/* Image with subtle hover zoom */}
              <div className="absolute inset-0 z-10 bg-linear-to-t from-background/40 to-transparent pointer-events-none" />
              <Image 
                src="/images/team/connected_hive.png"
                alt="Connected Hive Development"
                fill
                className="object-cover transition-transform duration-1000 group-hover:scale-105"
                priority
                loading="eager"
              />
              
              {/* Overlay elements like a card */}
              <div className="absolute bottom-8 left-8 right-8 z-20">
                <div className="bg-background/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
                  <div className="mb-4">
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-primary">Technical Synchronization</span>
                  </div>
                  <p className="text-foreground font-medium italic">
                    "Our architecture is designed to be alive. Every module, from the database to the neural network, speaks the same language."
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
