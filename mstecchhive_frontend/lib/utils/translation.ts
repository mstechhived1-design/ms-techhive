/**
 * Translation Utilities
 * Helper functions for translation operations
 */

import { Language } from '@/contexts/LanguageContext';
import { translationService } from '../services/translation.service';

/**
 * Translate dynamic content using API
 * Falls back to static translations if API is not configured
 */
export async function translateDynamic(
  text: string,
  targetLang: Language,
  fallback?: string
): Promise<string> {
  // If fallback is provided and API is not configured, use fallback
  if (fallback && process.env.NEXT_PUBLIC_TRANSLATE_ENGINE === 'static') {
    return fallback;
  }

  try {
    return await translationService.translate(text, targetLang);
  } catch (error) {
    console.error('Translation failed:', error);
    return fallback || text;
  }
}

/**
 * Translate HTML content (preserves HTML tags)
 */
export async function translateHTML(
  html: string,
  targetLang: Language
): Promise<string> {
  // Extract text content (simplified - for production, use a proper HTML parser)
  const textContent = html.replace(/<[^>]*>/g, '');
  
  if (!textContent.trim()) {
    return html; // No text to translate
  }

  try {
    const translated = await translationService.translate(textContent, targetLang);
    // Replace text content in HTML (simplified approach)
    return html.replace(textContent, translated);
  } catch (error) {
    console.error('HTML translation failed:', error);
    return html;
  }
}

/**
 * Check if API translation is available
 */
export function isAPITranslationAvailable(): boolean {
  const engine = process.env.NEXT_PUBLIC_TRANSLATE_ENGINE;
  const apiKey = process.env.NEXT_PUBLIC_TRANSLATE_API_KEY;
  return (engine === 'google' || engine === 'yandex') && !!apiKey;
}

