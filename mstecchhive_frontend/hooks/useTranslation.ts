/**
 * Custom hook for API-based translations
 * Use this for dynamic content that needs real-time translation
 */

import { useState, useCallback, useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translationService } from '@/lib/services/translation.service';

interface UseTranslationResult {
  translatedText: string;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
}

/**
 * Hook to translate dynamic content using API
 * Automatically translates when language changes
 */
export function useTranslation(
  text: string,
  fallback?: string
): UseTranslationResult {
  const { language, translateDynamic } = useLanguage();
  const [translatedText, setTranslatedText] = useState<string>(fallback || text);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const translate = useCallback(async () => {
    // Don't translate if English
    if (language === 'en') {
      setTranslatedText(fallback || text);
      setIsLoading(false);
      return;
    }

    // Don't translate empty strings
    if (!text || text.trim().length === 0) {
      setTranslatedText(fallback || text);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Always try to translate via backend API
      // Backend will handle static mode check and return original text if needed
      // Translation service now handles queuing and rate limiting
      const translated = await translateDynamic(text, fallback);
      setTranslatedText(translated);
    } catch (err) {
      const translationError = err instanceof Error ? err : new Error('Translation failed');
      setError(translationError);
      // Fallback to original text on error
      setTranslatedText(fallback || text);
    } finally {
      setIsLoading(false);
    }
  }, [text, language, fallback, translateDynamic]);

  useEffect(() => {
    // Debounce translation requests to avoid too many simultaneous calls
    const timeoutId = setTimeout(() => {
      translate();
    }, 100); // 100ms debounce

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, text]); // Depend directly on language and text to ensure re-translation on language change

  return {
    translatedText,
    isLoading,
    error,
    retry: translate,
  };
}

/**
 * Hook to translate multiple texts
 */
export function useBatchTranslation(
  texts: string[],
  fallbacks?: string[]
): {
  translatedTexts: string[];
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
} {
  const { language } = useLanguage();
  const [translatedTexts, setTranslatedTexts] = useState<string[]>(
    fallbacks || texts
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);

  const translate = useCallback(async () => {
    // Don't translate if English
    if (language === 'en') {
      setTranslatedTexts(fallbacks || texts);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Always try to translate via backend API
      // Backend will handle static mode check and return original texts if needed
      const translated = await translationService.translateBatch(texts, language);
      setTranslatedTexts(translated);
    } catch (err) {
      console.error('Batch translation error:', err);
      const translationError = err instanceof Error ? err : new Error('Translation failed');
      setError(translationError);
      // Fallback to original texts on error
      setTranslatedTexts(fallbacks || texts);
    } finally {
      setIsLoading(false);
    }
  }, [texts, language, fallbacks]);

  useEffect(() => {
    // Debounce batch translation requests
    const timeoutId = setTimeout(() => {
      translate();
    }, 200); // 200ms debounce for batch requests

    return () => clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, texts]); // Depend directly on language and texts to ensure re-translation on language change

  return {
    translatedTexts,
    isLoading,
    error,
    retry: translate,
  };
}

