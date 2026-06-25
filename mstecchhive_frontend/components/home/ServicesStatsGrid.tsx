'use client';

import { useLanguage } from '@/contexts/LanguageContext';
import FallingText from '@/components/ui/FallingText';
import CountUp from '@/components/ui/CountUp';
import { useState, useEffect } from 'react';

const testimonials = [
  {
    quote: "The final product exceeded my expectations. Impressed with the results!",
    author: "Arjun Sharma",
    role: "Founder, TechFlow",
    initials: "AS",
    color: "#FCD34D"
  },
  {
    quote: "Transformed our complex workflow into a seamless automated system. Absolute game changer.",
    author: "Priya Patel",
    role: "COO, Nexus Digital",
    initials: "PP",
    color: "#60A5FA"
  },
  {
    quote: "Their attention to detail in UI/UX and performance is unmatched in the industry.",
    author: "Vikram Reddy",
    role: "CTO, Spark Scale",
    initials: "VR",
    color: "#F87171"
  }
];

function TestimonialCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col justify-center h-full relative">
      <div className="flex flex-col gap-4">
        <span className="text-6xl text-primary/20 font-serif leading-none h-8 italic">"</span>
        <p className="text-xl font-medium text-card-foreground leading-snug">
          {testimonials[activeIndex].quote}
        </p>
        
        <div className="mt-4 flex items-center gap-4">
          <div 
            className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold text-black border-2 border-background shadow-sm"
            style={{ backgroundColor: testimonials[activeIndex].color }}
          >
            {testimonials[activeIndex].initials}
          </div>
          <div className="flex flex-col">
            <p className="text-card-foreground font-bold tracking-tight">{testimonials[activeIndex].author}</p>
            <p className="text-muted-foreground text-xs font-medium">{testimonials[activeIndex].role}</p>
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 flex gap-1.5">
        {testimonials.map((_, idx) => (
          <div 
            key={idx}
            className={`h-1 rounded-full transition-all duration-500 ${idx === activeIndex ? 'w-6 bg-primary' : 'w-2 bg-muted'}`}
          />
        ))}
      </div>
    </div>
  );
}

export function ServicesStatsGrid() {
  const { t } = useLanguage();
  
  return (
    <section className="w-full px-2 sm:px-4 md:px-8 max-w-7xl mx-auto mb-4 sm:mb-10 md:mb-20">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 h-auto md:h-[550px]">
        
        {/* Card 1: Services (Tall left) */}
        <div className="col-span-1 md:col-span-4 bg-card rounded-[32px] p-4 md:p-8 shadow-sm border border-border flex flex-col h-[500px] md:h-auto transition-all duration-500 overflow-hidden relative">
          <div className="flex items-center justify-between mb-4 z-20 relative">
            <h3 className="text-2xl font-bold text-card-foreground">{t('services')}</h3>
          </div>
          
          <div className="grow w-full relative">
            <FallingText 
              text="Web Development | Web Design | Mobile App Dev | Digital Marketing | AI Ad Generator | Custom Integrations | SEO Growth | Visual Identity | WhatsApp Automation | Content Strategy | UI/UX Design | E-commerce Solutions | Cloud Hosting"
              highlightWords={['Web Development', 'Web Design', 'Mobile App Dev', 'Digital Marketing', 'AI Ad Generator']}
              trigger="auto"
              delay={1500}
              backgroundColor="transparent"
              wireframes={false}
              gravity={0.5}
              fontSize="0.85rem"
              className="h-full"
            />
          </div>
        </div>

        {/* Middle Column */}
        <div className="col-span-1 md:col-span-4 flex flex-col gap-6 h-full">
            <div className="flex-1 bg-foreground text-background rounded-[32px] p-4 md:p-8 flex flex-col justify-center text-left transition-colors duration-500">
                <h3 className="text-3xl md:text-5xl font-bold mb-2">
                  <CountUp to={10000} duration={2} separator="," />+
                </h3>
                <p className="text-background/70 text-xs md:text-sm">
                    {t('usersInteracted')}
                </p>
            </div>

            <div className="flex-1 bg-card rounded-[32px] p-4 md:p-8 flex flex-col justify-center border border-border shadow-sm transition-colors duration-500">
                <h3 className="text-3xl md:text-5xl font-bold mb-2 text-card-foreground">
                  <CountUp to={15} duration={1.5} />+
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm">
                    {t('companiesWorked')}
                </p>
            </div>
        </div>

        <div className="col-span-1 md:col-span-4 bg-card rounded-[32px] p-4 md:p-8 shadow-sm border border-border h-[350px] md:h-auto transition-colors duration-500 overflow-hidden relative">
          <TestimonialCarousel />
        </div>

      </div>
    </section>
  );
}


export default ServicesStatsGrid;