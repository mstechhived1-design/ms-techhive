'use client';

import React, { useState, useEffect } from 'react';
import PillNav from '@/components/ui/PillNav';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { useLanguage } from '@/contexts/LanguageContext';

export function FloatingNavbar() {
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch by only using translations after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Default English labels for server-side rendering
  const defaultNavItems = [
    { label: 'About', href: '/about' },
    { label: 'Services', href: '/services' },
    { label: 'Products', href: '/products' },
    { label: 'Industries', href: '/industries' },
    { label: 'Careers', href: '/careers' },
    { label: 'Contact', href: '/contact' }
  ];

  // Translated labels for client-side rendering
  const translatedNavItems = [
    { label: t('about'), href: '/about' },
    { label: t('services'), href: '/services' },
    { label: t('products'), href: '/products' },
    { label: t('industries'), href: '/industries' },
    { label: t('careers'), href: '/careers' },
    { label: t('contact'), href: '/contact' }
  ];

  const navItems = mounted ? translatedNavItems : defaultNavItems;

  return (
    <PillNav 
      items={navItems}
      logo="/logo/tortoise.svg"
      showThemeToggle={true}
      showLanguageToggle={true}
      themeToggle={<ThemeToggle />}
      languageToggle={<LanguageToggle />}
    />
  );
}
