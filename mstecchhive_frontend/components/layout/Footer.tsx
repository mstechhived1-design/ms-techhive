'use client';

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { motion, Variants } from 'framer-motion';
import { 
  Facebook, 
  Instagram, 
  Linkedin, 
  Twitter, 
  Mail, 
  Phone, 
  MapPin, 
  ExternalLink 
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only using translations after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const socialLinks = [
    { icon: <Facebook size={20} />, href: "https://www.facebook.com/people/M-Techhive/pfbid0Ww9biEdpMhukjnpbiEaaYuYazmQPbvBNmDVJNinF5bCZehDyB4BUV6XXotrJuhV2l/", label: "Facebook" },
    { icon: <Instagram size={20} />, href: "https://www.instagram.com/mstechhive/", label: "Instagram" },
    { icon: <Linkedin size={20} />, href: "https://www.linkedin.com/in/ms-tech-hive-08aa7a378/", label: "LinkedIn" },
    { icon: <Twitter size={20} />, href: "https://x.com/MSTECHHIVE", label: "X" },
  ];

  // Default English labels for server-side rendering
  const defaultQuickLinks = [
    { label: 'Home', href: "/" },
    { label: 'About', href: "/about" },
    { label: 'Services', href: "/services" },
    { label: 'Products', href: "/products" },
    { label: 'Industries', href: "/industries" },
    { label: 'Careers', href: "/careers" },
    { label: 'Contact', href: "/contact" },
  ];

  // Translated labels for client-side rendering
  const translatedQuickLinks = [
    { label: t('home'), href: "/" },
    { label: t('about'), href: "/about" },
    { label: t('services'), href: "/services" },
    { label: t('products'), href: "/products" },
    { label: t('industries'), href: "/industries" },
    { label: t('careers'), href: "/careers" },
    { label: t('contact'), href: "/contact" },
  ];

  const quickLinks = mounted ? translatedQuickLinks : defaultQuickLinks;

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1
      }
    }
  };

  const itemVariants: Variants = {
    hidden: { y: 30, opacity: 0, scale: 0.95 },
    visible: {
      y: 0,
      opacity: 1,
      scale: 1,
      transition: { 
        duration: 0.6, 
        ease: [0.25, 0.46, 0.45, 0.94] // Custom easing for smooth animation
      }
    }
  };

  const linkItemVariants: Variants = {
    hidden: { x: -20, opacity: 0 },
    visible: {
      x: 0,
      opacity: 1,
      transition: { 
        duration: 0.5, 
        ease: "easeOut" 
      }
    }
  };

  return (
    <footer className="w-full bg-background border-t border-border/50 pt-12 sm:pt-16 lg:pt-20 pb-6 sm:pb-8 lg:pb-10 px-4 sm:px-6 md:px-12 relative overflow-hidden">
      {/* Subtle Background Glow */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-full h-[300px] bg-primary/2 blur-[120px] rounded-full -z-10 pointer-events-none" />
      
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        className="max-w-7xl mx-auto"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 lg:gap-8 mb-12 sm:mb-16">
          
          {/* Brand Section */}
          <motion.div variants={itemVariants} className="flex flex-col gap-6 lg:col-span-1">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative w-12 h-12 overflow-hidden rounded-full bg-black flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Image 
                  src="/logo/tortoise.svg" 
                  alt="MS Tech Hive Logo" 
                  width={48}
                  height={48}
                  className="object-cover block w-full h-full"
                />
              </div>
              <span className="text-xl font-black tracking-tighter text-foreground group-hover:text-primary transition-colors" suppressHydrationWarning>
                {mounted ? t('branding') : 'MS TECH HIVE'}
              </span>
            </Link>
            <p className="text-muted-foreground text-sm font-medium leading-relaxed max-w-xs" suppressHydrationWarning>
              {mounted ? t('footerPitch') : 'We help businesses across industries automate their workflows and accelerate growth through cutting-edge technology solutions.'}
            </p>
            <div className="flex items-center gap-4">
              {socialLinks.map((social, idx) => (
                <motion.a
                  key={idx}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  variants={itemVariants}
                  whileHover={{ y: -3, scale: 1.1 }}
                  className="w-10 h-10 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-primary hover:border-primary/40 hover:bg-primary/5 transition-all duration-300"
                  aria-label={social.label}
                >
                  {social.icon}
                </motion.a>
              ))}
            </div>
          </motion.div>

          {/* Quick Links */}
          <motion.div variants={itemVariants} className="flex flex-col gap-6">
            <h4 className="text-sm font-black uppercase tracking-[0.2em] text-foreground/80" suppressHydrationWarning>
              {mounted ? t('quickLinks') : 'Quick Links'}
            </h4>
            <nav className="flex flex-col gap-3">
              {quickLinks.map((link, idx) => (
                <motion.div
                  key={idx}
                  variants={linkItemVariants}
                >
                  <Link 
                    href={link.href}
                    className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                  >
                    <span className="w-0 h-px bg-primary group-hover:w-4 transition-all duration-300" />
                    {link.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
          </motion.div>

          {/* Contact Info */}
          <motion.div variants={itemVariants} className="flex flex-col gap-6 lg:col-span-1">
            <h4 className="text-sm font-black uppercase tracking-[0.2em] text-foreground/80" suppressHydrationWarning>
              {mounted ? t('contactInfo') : 'Contact Info'}
            </h4>
            <div className="flex flex-col gap-4">
              <motion.a 
                href="mailto:info@mstechhive.com" 
                variants={linkItemVariants}
                className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground transition-colors group"
              >
                <motion.div 
                  className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                >
                  <Mail size={16} />
                </motion.div>
                info@mstechhive.com
              </motion.a>
              <motion.a 
                href="tel:+919032223352" 
                variants={linkItemVariants}
                className="flex items-center gap-3 text-sm text-muted-foreground hover:text-foreground transition-colors group"
              >
                <motion.div 
                  className="w-8 h-8 rounded-lg bg-foreground/5 flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300"
                  whileHover={{ scale: 1.1, rotate: -5 }}
                >
                  <Phone size={16} />
                </motion.div>
                +91 9032223352
              </motion.a>
            </div>
          </motion.div>

          {/* Location / Action */}
          <motion.div variants={itemVariants} className="flex flex-col gap-6">
            <h4 className="text-sm font-black uppercase tracking-[0.2em] text-foreground/80">
              Presence
            </h4>
            <motion.div
              whileHover={{ scale: 1.02, y: -2 }}
              transition={{ duration: 0.3 }}
            >
              <Link 
                href="https://maps.app.goo.gl/Dqwqn6N1bhHzcBJa6"
                target="_blank"
                rel="noopener noreferrer"
                className="relative group overflow-hidden rounded-2xl border border-border/50 bg-card p-6 block hover:border-primary/30 transition-all duration-500"
              >
              <div className="flex items-center gap-3 mb-2">
                <motion.div
                  whileHover={{ rotate: 360, scale: 1.1 }}
                  transition={{ duration: 0.5 }}
                  className="inline-block"
                >
                  <MapPin size={18} className="text-primary" />
                </motion.div>
                <span className="text-sm font-bold text-foreground" suppressHydrationWarning>
                  {mounted ? t('viewLocation') : 'View Location'}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Experience our innovative labs and workspace where global solutions are engineered.
              </p>
              <div className="mt-4 flex items-center text-[10px] font-black uppercase tracking-widest text-primary gap-2 transition-transform group-hover:translate-x-1">
                Open Map <ExternalLink size={12} />
              </div>
              <div className="absolute top-0 right-0 p-2 opacity-5">
                <MapPin size={64} />
              </div>
            </Link>
            </motion.div>
          </motion.div>

        </div>

        {/* Bottom Bar */}
        <motion.div 
          variants={itemVariants}
          className="pt-6 sm:pt-8 lg:pt-10 border-t border-border/40 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6"
        >
          <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-widest" suppressHydrationWarning>
            &copy; {new Date().getFullYear()} {mounted ? t('branding') : 'MS TECH HIVE'}. All rights reserved.
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 lg:gap-8 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
            <Link href="/privacy" className="hover:text-primary transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-primary transition-colors">Terms of Service</Link>
            <Link href="/login" className="hover:text-primary transition-colors flex items-center gap-1 border border-border/60 hover:border-primary/40 px-3 py-1 rounded-lg text-muted-foreground hover:text-primary transition-all duration-300">Login</Link>
          </div>
        </motion.div>
      </motion.div>
    </footer>
  );
};
