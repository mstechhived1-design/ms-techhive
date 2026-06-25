'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import gsap from 'gsap';
import { Mail, Phone, MapPin, Clock, CheckCircle2 } from 'lucide-react';
import { gpuDefaults } from '@/lib/utils/gsap';

export function ContactHero() {
  const { t } = useLanguage();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || typeof window === 'undefined') return;

    // Preload: Set elements to visible state immediately (no animations)
    if (titleRef.current) {
      gsap.set(titleRef.current, {
        y: 0,
        opacity: 1,
        force3D: true,
      });
    }

    const subtextElements = containerRef.current.querySelectorAll('.hero-subtext');
    subtextElements.forEach((el) => {
      gsap.set(el, {
        y: 0,
        opacity: 1,
        force3D: true,
      });
    });
  }, []);

  return (
    <section ref={containerRef} className="relative pt-24 sm:pt-32 pb-12 sm:pb-20 px-2 sm:px-6 overflow-hidden bg-background">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(45%_40%_at_50%_50%,var(--color-primary-soft)_0%,transparent_100%)] opacity-20" />
      
      <div className="max-w-7xl mx-auto text-center relative z-10">
        <h1 ref={titleRef} className="text-4xl sm:text-6xl md:text-8xl font-black tracking-tighter leading-none text-foreground mb-8">
          {t('contactHeroTitle')}
        </h1>
        <p className="hero-subtext text-xl md:text-2xl text-muted-foreground font-medium max-w-3xl mx-auto leading-relaxed tracking-tight">
          {t('contactHeroSubtitle')}
        </p>
      </div>
    </section>
  );
}

export function ContactInfo() {
  const { t } = useLanguage();

  const infoItems = [
    { 
      icon: <Mail className="w-6 h-6" />, 
      label: t('contactEmailLabel'), 
      value: "info@mstechhive.com", 
      href: "mailto:info@mstechhive.com" 
    },
    { 
      icon: <Phone className="w-6 h-6" />, 
      label: t('contactPhoneLabel'), 
      value: "+91 9032223352", 
      href: "tel:+919032223352" 
    },
    { 
      icon: <MapPin className="w-6 h-6" />, 
      label: t('contactAddressLabel'), 
      value: t('viewOurLocation'), 
      href: "https://maps.app.goo.gl/v5TJF1wBD1MMPzEk7"
    }
  ];

  const businessHours = [
    { label: t('contactHoursWeekdays'), value: "" },
    { label: t('contactHoursWeekends'), value: "" }
  ];

  const whyChooseUs = [
    t('whyChoosePoint1'),
    t('whyChoosePoint2'),
    t('whyChoosePoint3'),
    t('whyChoosePoint4')
  ];

  return (
    <div className="flex flex-col gap-12">
      <div>
        <h3 className="text-2xl font-black tracking-tight mb-8">
          {t('contactInfoTitle')}
        </h3>
        <div className="grid gap-6">
          {infoItems.map((item, i) => (
            <a 
              key={i} 
              href={item.href} 
              target={item.label === t('contactAddressLabel') ? "_blank" : undefined}
              className="flex items-center gap-4 group p-4 rounded-2xl bg-card border border-border/50 hover:border-primary/30 transition-all"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                {item.icon}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-1">{item.label}</p>
                <p className="font-bold text-foreground">{item.value}</p>
              </div>
            </a>
          ))}
        </div>
      </div>

      <div className="p-8 rounded-[2rem] bg-zinc-900 text-white relative overflow-hidden group">
        <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform duration-700">
          <Clock size={80} strokeWidth={1} />
        </div>
        <h3 className="text-xl font-black tracking-tight mb-6 flex items-center gap-3">
          <Clock className="w-5 h-5 text-primary" />
          {t('contactHoursTitle')}
        </h3>
        <div className="space-y-3">
          {businessHours.map((hour, i) => (
            <p key={i} className="text-sm font-medium text-zinc-400">
              {hour.label}
            </p>
          ))}
        </div>
      </div>

      <div className="p-8 rounded-[2rem] border border-primary/20 bg-primary/5">
        <h3 className="text-xl font-black tracking-tight mb-6 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-primary" />
          {t('whyChooseUsContactTitle')}
        </h3>
        <ul className="space-y-4">
          {whyChooseUs.map((point, i) => (
            <li key={i} className="flex items-start gap-3 text-sm font-medium text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2" />
              {point}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ContactForm() {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: '',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const { contactService } = await import('@/lib/services');
      await contactService.submitContact({
        name: formData.name,
        email: formData.email,
        phone: formData.phone || undefined,
        company: formData.company || undefined,
        subject: formData.subject || 'General Inquiry',
        message: formData.message,
      });
      setSuccess(true);
      setFormData({ name: '', email: '', phone: '', company: '', subject: '', message: '' });
      setTimeout(() => setSuccess(false), 5000);
    } catch (error: any) {
      console.error('Error submitting contact:', error);
      alert(error.response?.data?.error || 'Failed to send message. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-10 md:p-12 rounded-[3rem] bg-card border border-border shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 blur-3xl rounded-full translate-x-1/2 -translate-y-1/2" />
      
      <h3 className="text-2xl sm:text-3xl font-black tracking-tighter mb-10">
        {t('contactFormTitle')}
      </h3>

      {success && (
        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/20 rounded-2xl text-green-500">
          <CheckCircle2 className="w-5 h-5 inline mr-2" />
          Message sent successfully! We'll get back to you soon.
        </div>
      )}

      <form className="space-y-6" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
              {t('fullNameLabel')} <span className="text-primary">*</span>
            </label>
            <input 
              type="text" 
              placeholder={t('fullNamePlaceholder')}
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full h-14 px-6 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium"
              required
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
              {t('emailAddressLabel')} <span className="text-primary">*</span>
            </label>
            <input 
              type="email" 
              placeholder={t('emailAddressPlaceholder')}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full h-14 px-6 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
              Phone
            </label>
            <input 
              type="tel" 
              placeholder="Your phone number"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full h-14 px-6 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
              {t('companyNameLabel')}
            </label>
            <input 
              type="text" 
              placeholder={t('companyNamePlaceholder')}
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              className="w-full h-14 px-6 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
            Subject <span className="text-primary">*</span>
          </label>
          <input 
            type="text" 
            placeholder="What is this regarding?"
            value={formData.subject}
            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
            className="w-full h-14 px-6 rounded-2xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">
            {t('messageLabel')} <span className="text-primary">*</span>
          </label>
          <textarea 
            placeholder={t('messagePlaceholder')}
            rows={5}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            className="w-full p-6 rounded-3xl bg-muted/50 border border-border focus:border-primary/50 focus:bg-background transition-all outline-none font-medium resize-none"
            required
          />
        </div>

        <button 
          type="submit"
          disabled={loading}
          className="w-full h-16 rounded-2xl bg-primary text-primary-foreground font-black uppercase tracking-[0.2em] text-sm hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Sending...' : t('sendMessageButton')}
        </button>
      </form>
    </div>
  );
}
