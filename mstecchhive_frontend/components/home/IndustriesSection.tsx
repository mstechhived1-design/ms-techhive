'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { 
  HeartPulse, 
  GraduationCap, 
  Utensils, 
  ShoppingBag, 
  Building2, 
  Monitor,
  ArrowRight,
  Globe2
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export function IndustriesSection() {
  const { t } = useLanguage();

  const industries = [
    { icon: <HeartPulse className="w-8 h-8" />, label: t('healthcare'), color: "from-rose-500/20 to-red-500/20" },
    { icon: <GraduationCap className="w-8 h-8" />, label: t('education'), color: "from-blue-500/20 to-indigo-500/20" },
    { icon: <Utensils className="w-8 h-8" />, label: t('restaurant'), color: "from-orange-500/20 to-amber-500/20" },
    { icon: <ShoppingBag className="w-8 h-8" />, label: t('retail'), color: "from-emerald-500/20 to-teal-500/20" },
    { icon: <Building2 className="w-8 h-8" />, label: t('construction'), color: "from-zinc-500/20 to-slate-500/20" },
    { icon: <Monitor className="w-8 h-8" />, label: t('itCompany'), color: "from-cyan-500/20 to-blue-500/20" }
  ];

  return (
    <section className="w-full py-8 sm:py-32 px-2 sm:px-6 md:px-12 bg-background relative overflow-hidden border-t border-border/50">
      {/* Background patterns */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-primary/2 blur-[120px] rounded-full -z-10 pointer-events-none" />
      
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          
          {/* Left Side: Visual */}
          <div className="relative order-2 lg:order-1">
            <div className="relative aspect-square max-w-xl mx-auto rounded-[3rem] overflow-hidden border border-border/40 shadow-2xl bg-card">
              <Image 
                src="/images/industries/industries_visual.png"
                alt="Industries Visual"
                fill
                className="object-cover transition-transform duration-1000 hover:scale-105"
                priority
                loading="eager"
              />
              <div className="absolute inset-0 bg-linear-to-t from-background/60 via-transparent to-transparent z-10" />
            </div>
            
            {/* Floating Stats or Element */}
            <div className="absolute -bottom-10 -right-10 hidden xl:flex flex-col gap-4 p-8 bg-background/60 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl z-20">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary">
                  <Globe2 size={24} />
                </div>
                <div>
                  <div className="text-2xl font-black text-foreground tracking-tighter">12+</div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Markets Served</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side: Content */}
          <div className="order-1 lg:order-2">
            <div className="mb-8 sm:mb-12">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 mb-6 font-bold text-[10px] text-primary uppercase tracking-[0.2em]">
                Sector Specifics
              </div>
              <h2 className="text-2xl sm:text-4xl md:text-6xl font-black tracking-tighter leading-tight text-foreground mb-6">
                {t('industriesTitle')}
              </h2>
              <p className="text-muted-foreground text-lg md:text-xl font-medium leading-relaxed opacity-80">
                {t('industriesSubtitle')}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-12">
              {industries.map((item, idx) => (
                <div 
                  key={idx}
                  className="group flex flex-col items-center justify-center p-6 rounded-3xl bg-card border border-border/50 hover:border-primary/40 transition-all duration-300 text-center gap-4 shadow-sm hover:shadow-xl hover:shadow-primary/5"
                >
                  <div className={`w-16 h-16 rounded-2xl bg-linear-to-br ${item.color} flex items-center justify-center text-primary group-hover:scale-110 transition-transform duration-500`}>
                    {item.icon}
                  </div>
                  <span className="text-sm font-bold tracking-tight text-foreground/90">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Link 
                href="/industries"
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-foreground text-background font-bold text-sm tracking-tight hover:bg-foreground/80 transition-all flex items-center justify-center gap-2 group"
              >
                {t('viewAllIndustries')}
                <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
              </Link>
              
              <Link 
                href="/services"
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-primary/10 border border-primary/20 text-primary font-bold text-sm tracking-tight hover:bg-primary/20 transition-all flex items-center justify-center gap-2"
              >
                {t('exploreServicesCTA')}
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
