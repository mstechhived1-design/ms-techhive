/**
 * TranslatedText Component
 * Example component showing how to use API translations for dynamic content
 */

'use client';

import React from 'react';
import { useTranslation } from '@/hooks/useTranslation';

interface TranslatedTextProps {
  text: string;
  fallback?: string;
  className?: string;
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
  showLoading?: boolean;
}

export function TranslatedText({
  text,
  fallback,
  className = '',
  as: Component = 'p',
  showLoading = false,
}: TranslatedTextProps) {
  const { translatedText, isLoading } = useTranslation(text, fallback);

  if (isLoading && showLoading) {
    return (
      <Component className={className}>
        <span className="opacity-50">Translating...</span>
      </Component>
    );
  }

  return <Component className={className}>{translatedText}</Component>;
}

