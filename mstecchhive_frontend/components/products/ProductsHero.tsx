'use client';

import React from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { Package } from 'lucide-react';
import { parseTranslation } from '@/utils/parseTranslation';

export default function ProductsHero() {
  const { t } = useLanguage();

  return (
    <section className="relative pt-12 sm:pt-20 pb-8 sm:pb-16 overflow-hidden">
      {/* Background decoration - subtle gradients that work in both modes */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full -z-10">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/5 rounded-full blur-[100px] dark:bg-primary/10" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/5 rounded-full blur-[100px] dark:bg-blue-500/10" />
      </div>

      <div className="container mx-auto px-2 sm:px-6">
        <div className="max-w-4xl mx-auto flex flex-col items-center text-center">
          <div className="flex flex-col items-center">
            <span className="inline-flex items-center gap-2 text-primary font-bold tracking-widest uppercase text-sm mb-4">
              <Package size={16} />
              {t('ourProducts')}
            </span>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-black mb-8 leading-[0.9] text-foreground">
              {parseTranslation(t('productsPageTitle'))}
            </h1>
          </div>
          
          <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed max-w-2xl font-medium text-center">
            {t('productsPageSubtitle')}
          </p>
        </div>
      </div>
    </section>
  );
}

