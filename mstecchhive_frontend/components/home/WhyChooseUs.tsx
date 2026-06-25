'use client';

import React from 'react';
import { 
  Zap, 
  Target, 
  LayoutGrid, 
  Trophy, 
  Layers, 
  Gauge,
  BarChart3
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export function WhyChooseUs() {
  const { t } = useLanguage();
  
  const features = [
    {
      icon: <Zap className="w-6 h-6" />,
      title: t('automationExcellence'),
      description: t('automationExcellenceDesc'),
      color: "from-amber-400/20 to-orange-500/20"
    },
    {
      icon: <Target className="w-6 h-6" />,
      title: t('growthAcceleration'),
      description: t('growthAccelerationDesc'),
      color: "from-blue-400/20 to-indigo-500/20"
    },
    {
      icon: <LayoutGrid className="w-6 h-6" />,
      title: t('industryExpertise'),
      description: t('industryExpertiseDesc'),
      color: "from-emerald-400/20 to-teal-500/20"
    },
    {
      icon: <Trophy className="w-6 h-6" />,
      title: t('provenResults'),
      description: t('provenResultsDesc'),
      color: "from-rose-400/20 to-red-500/20"
    },
    {
      icon: <Layers className="w-6 h-6" />,
      title: t('scalability'),
      description: t('scalabilityDesc'),
      color: "from-cyan-400/20 to-blue-500/20"
    },
    {
      icon: <Gauge className="w-6 h-6" />,
      title: t('resourceOptimization'),
      description: t('resourceOptimizationDesc'),
      color: "from-purple-400/20 to-pink-500/20"
    }
  ];

  return (
    <section className="w-full py-8 sm:py-24 px-2 sm:px-6 md:px-12 bg-background relative overflow-hidden">
      {/* Dynamic Background Accents */}
      <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-primary/5 blur-[100px] rounded-full -z-10 pointer-events-none animate-pulse" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[40%] bg-primary/3 blur-[120px] rounded-full -z-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col items-center text-center mb-10 sm:mb-20 px-4">
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 mb-4 sm:mb-8 font-bold text-[10px] text-primary uppercase tracking-[0.2em] backdrop-blur-md">
              <BarChart3 size={14} />
              Our Excellence
            </div>
            
            <h2 className="text-2xl sm:text-4xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.1] text-foreground mb-4 sm:mb-8 text-balance">
              {t('whyChooseTitle')}
            </h2>
            
            <p className="text-muted-foreground text-lg md:text-xl font-medium max-w-2xl leading-relaxed opacity-80">
              {t('whyChooseSubtitle')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <div 
              key={idx}
              className="group relative h-full cursor-default"
            >
              <div className="h-full bg-card hover:bg-muted/30 border border-border/40 hover:border-primary/40 rounded-[2.5rem] p-4 sm:p-10 transition-all duration-500 shadow-xs hover:shadow-2xl hover:shadow-primary/10 flex flex-col items-start gap-8 overflow-hidden backdrop-blur-sm">
                
                {/* Visual Glow Accent */}
                <div className={`absolute -top-10 -right-10 w-32 h-32 bg-linear-to-br ${feature.color} opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-2xl rounded-full pointer-events-none`} />
                
                <div className="w-16 h-16 rounded-[1.25rem] bg-foreground/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-500 relative z-10 scale-100 group-hover:rotate-6">
                  {feature.icon}
                </div>
                
                <div className="flex flex-col gap-4 relative z-10">
                  <h3 className="text-2xl font-bold text-foreground tracking-tight group-hover:text-primary transition-colors duration-300">
                    {feature.title}
                  </h3>
                  <p className="text-muted-foreground text-base leading-relaxed font-medium opacity-90">
                    {feature.description}
                  </p>
                </div>

                <div className="mt-auto pt-4 flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.15em] text-primary/0 group-hover:text-primary transition-all duration-500 translate-x-[-15px] group-hover:translate-x-0">
                  <span>Explore Impact</span>
                  <div className="w-10 h-px bg-primary scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 delay-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
