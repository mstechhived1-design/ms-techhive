'use client';

import React, { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { useLanguage } from '@/contexts/LanguageContext';

// Lazy load components
const CareersHero = dynamic(() => import('@/components/careers/CareersHero').then(mod => ({ default: mod.CareersHero })), {
  ssr: false,
  loading: () => <div className="h-screen" />
});

const JobOpenings = dynamic(() => import('@/components/careers/JobOpenings').then(mod => ({ default: mod.JobOpenings })), {
  ssr: false,
  loading: () => <div className="h-96" />
});

// Memoized perks data - will be translated in component
const perkKeys = [
  { labelKey: 'remoteFirst', descKey: 'remoteFirstDesc' },
  { labelKey: 'flexibleFlow', descKey: 'flexibleFlowDesc' },
  { labelKey: 'growthFund', descKey: 'growthFundDesc' },
  { labelKey: 'premiumGear', descKey: 'premiumGearDesc' }
] as const;

// Memoized perk card component
const PerkCard = React.memo(({ perk, idx, t }: { perk: typeof perkKeys[number]; idx: number; t: (key: string) => string }) => (
  <div
    className="group relative bg-white/10 border border-white/20 hover:border-primary/60 hover:bg-white/20 p-8 rounded-3xl transition-all duration-500 animate-in fade-in slide-in-from-bottom-5 shadow-lg hover:shadow-xl hover:-translate-y-1 overflow-hidden backdrop-blur-md"
    style={{ animationDelay: `${idx * 100}ms` }}
  >
    <div className="absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    <div className="relative z-10">
      <div className="text-primary/40 mb-6 font-serif italic text-3xl group-hover:text-primary transition-colors">
        0{idx + 1}
      </div>
      <h4 className="text-sm font-bold uppercase tracking-widest mb-3 group-hover:text-foreground text-muted-foreground transition-colors">{t(perk.labelKey)}</h4>
      <p className="text-muted-foreground font-light text-sm leading-relaxed">{t(perk.descKey)}</p>
    </div>
  </div>
));

PerkCard.displayName = 'PerkCard';

// Memoized page component
const CareersPageContent = React.memo(() => {
  const { t } = useLanguage();
  
  return (
    <main className="min-h-screen bg-background animate-in fade-in duration-300">
      <CareersHero />
      
      {/* Artistic Manifesto/Value Section */}
      <section className="py-12 sm:py-16 lg:py-24 bg-background overflow-hidden">
        <div className="container mx-auto px-2 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 sm:gap-16 lg:gap-20 items-center">
            <div className="animate-in fade-in slide-in-from-left-12 duration-800">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-primary/60 mb-8 block">
                {t('ourPhilosophy')}
              </span>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-light tracking-tight mb-6 sm:mb-8 lg:mb-10 leading-tight">
                We believe in the power <br className="hidden sm:block" />
                of <span className="italic font-serif">{t('synchronicity')}</span>.
              </h2>
              <div className="space-y-8">
                <div className="flex gap-6">
                  <div className="shrink-0 w-px h-12 bg-primary/20" />
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-widest mb-2">{t('autonomy')}</h4>
                    <p className="text-muted-foreground font-light text-sm leading-relaxed">
                      {t('autonomyDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="shrink-0 w-px h-12 bg-primary/20" />
                  <div>
                    <h4 className="text-sm font-bold uppercase tracking-widest mb-2">{t('modernism')}</h4>
                    <p className="text-muted-foreground font-light text-sm leading-relaxed">
                      {t('modernismDesc')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative aspect-square md:aspect-video rounded-3xl overflow-hidden bg-white/10 border border-white/20 backdrop-blur-md animate-in fade-in zoom-in-90 duration-800 shadow-xl group hover:border-primary/50 transition-colors">
               <div className="absolute inset-0 bg-linear-to-tr from-primary/20 via-transparent to-primary/10 group-hover:from-primary/30 transition-colors duration-500" />
               <div className="absolute inset-0 flex items-center justify-center p-8 sm:p-12 text-center text-foreground text-lg sm:text-xl md:text-2xl font-light italic leading-relaxed">
                 "{t('hiveQuote')}"
               </div>
               <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8">
                  <span className="text-[10px] uppercase tracking-widest text-primary font-bold px-4 py-2 rounded-full border border-primary/30 bg-background/50 backdrop-blur-md">
                    MS TECH HIVE LABS
                  </span>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Perks Staggered Grid */}
      <section className="py-12 sm:py-16 lg:py-24 bg-muted/20 border-y border-border/50">
        <div className="container mx-auto px-2 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 lg:gap-12">
            {perkKeys.map((perk, idx) => (
              <PerkCard key={perk.labelKey} perk={perk} idx={idx} t={t} />
            ))}
          </div>
        </div>
      </section>

      <JobOpenings />

      <section className="py-12 sm:py-24 lg:py-32 bg-background overflow-hidden relative">
        <div className="container mx-auto px-2 sm:px-6 text-center relative z-10">
          <h2 className="text-2xl sm:text-4xl md:text-5xl font-light mb-6 sm:mb-8 tracking-tight">{t('dontSeeFit')}</h2>
          <p className="text-muted-foreground font-light max-w-2xl mx-auto mb-8 sm:mb-12 leading-relaxed text-sm sm:text-base">
            {t('dontSeeFitDesc')}
          </p>
          <a 
            href="mailto:careers@mstechhive.com" 
            className="inline-flex items-center gap-4 text-sm font-bold uppercase tracking-[0.2em] group"
          >
            <span className="w-12 h-px bg-primary/40 group-hover:w-20 transition-all duration-500" />
            {t('sendGeneralApplication')}
            <span className="w-12 h-px bg-primary/40 group-hover:w-20 transition-all duration-500" />
          </a>
        </div>
        
        <div className="absolute bottom-[-10%] left-1/2 -translate-x-1/2 whitespace-nowrap text-[20vw] font-black opacity-[0.02] pointer-events-none select-none">
          THE FUTURE IS HIVE
        </div>
      </section>
    </main>
  );
});

CareersPageContent.displayName = 'CareersPageContent';

export default function CareersPage() {
  return <CareersPageContent />;
}
