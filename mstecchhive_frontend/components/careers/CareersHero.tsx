'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { parseTranslation } from '@/utils/parseTranslation';

export const CareersHero = React.memo(() => {
  const { t } = useLanguage();
  return (
    <section className="relative min-h-[90vh] flex flex-col items-center justify-center overflow-hidden bg-background px-2 sm:px-6 pt-20 sm:pt-32">
      {/* Background Artistic Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px]" />

        {/* Fine Grain/Noise Overlay simulation if possible, or just subtle lines */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")` }} />
      </div>

      <div className="relative z-10 w-full max-w-5xl">
        <div className="text-center">
          <span className="inline-block text-xs font-bold uppercase tracking-[0.3em] text-primary mb-8 px-4 py-1.5 rounded-full border border-primary/20 bg-primary/5">
            {t('joinTheCollective')}
          </span>
          <h1 className="text-5xl md:text-8xl font-light tracking-tight mb-8 leading-[1.1]">
            {parseTranslation(t('careersHeroTitle'))}
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-light leading-relaxed">
            {t('careersHeroSubtitle')}
          </p>
        </div>

        <div className="mt-16 flex justify-center">
          <div className="w-px h-24 bg-linear-to-b from-primary/50 to-transparent" />
        </div>
      </div>
    </section>
  );
});

CareersHero.displayName = 'CareersHero';
