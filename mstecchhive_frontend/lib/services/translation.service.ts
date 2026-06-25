/**
 * Translation Service
 * Supports both static translations and API-based translations
 * Uses backend API which handles Google Cloud Translation API or Yandex Translate securely
 */

import { Language } from '@/contexts/LanguageContext';
import { apiClient } from '../client/apiClient';
import { logger } from '@/utils/logger';

interface TranslationCache {
  [key: string]: string;
}

interface PendingRequest {
  text: string;
  targetLang: Language;
  resolve: (value: string) => void;
  reject: (error: Error) => void;
}

class TranslationService {
  private cache: TranslationCache = {};
  private cacheKey = 'translation_cache';
  private requestQueue: PendingRequest[] = [];
  private isProcessingQueue = false;
  private lastRequestTime = 0;
  private minRequestInterval = 100; // Minimum 100ms between requests
  private maxConcurrentRequests = 3;
  private activeRequests = 0;
  private rateLimitedUntil = 0;
  private readonly RATE_LIMIT_COOLDOWN = 60000; // 1 minute cooldown after rate limit

  constructor() {
    // Load cache from localStorage
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem(this.cacheKey);
        if (cached) {
          this.cache = JSON.parse(cached);
        }
        // Load rate limit state
        const rateLimitState = localStorage.getItem('translation_rate_limit');
        if (rateLimitState) {
          const parsed = JSON.parse(rateLimitState);
          this.rateLimitedUntil = parsed.until || 0;
        }
      } catch (error) {
        logger.error('Failed to load translation cache:', error);
      }
    }
  }

  /**
   * Save translation to cache
   */
  private saveToCache(key: string, translation: string): void {
    this.cache[key] = translation;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(this.cacheKey, JSON.stringify(this.cache));
      } catch (error) {
        logger.error('Failed to save translation cache:', error);
      }
    }
  }

  /**
   * Get cached translation
   */
  private getCached(key: string): string | null {
    return this.cache[key] || null;
  }

  /**
   * Generate cache key from text and target language
   */
  private getCacheKey(text: string, targetLang: Language): string {
    return `${text}_${targetLang}`;
  }

  /**
   * Check if we're currently rate limited
   */
  private isRateLimited(): boolean {
    return Date.now() < this.rateLimitedUntil;
  }

  /**
   * Set rate limit cooldown
   */
  private setRateLimited(): void {
    this.rateLimitedUntil = Date.now() + this.RATE_LIMIT_COOLDOWN;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('translation_rate_limit', JSON.stringify({ until: this.rateLimitedUntil }));
      } catch (error) {
        logger.error('Failed to save rate limit state:', error);
      }
    }
  }

  /**
   * Process queued translation requests
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return;
    }

    // Check if rate limited before processing
    if (this.isRateLimited()) {
      // Reject all pending requests with rate limit error
      while (this.requestQueue.length > 0) {
        const request = this.requestQueue.shift();
        if (request) {
          request.reject(new Error('Rate limit exceeded. Please try again later.'));
        }
      }
      return;
    }

    this.isProcessingQueue = true;

    while (this.requestQueue.length > 0 && this.activeRequests < this.maxConcurrentRequests && !this.isRateLimited()) {
      const request = this.requestQueue.shift();
      if (!request) break;

      this.activeRequests++;
      
      // Throttle requests
      const timeSinceLastRequest = Date.now() - this.lastRequestTime;
      if (timeSinceLastRequest < this.minRequestInterval) {
        await new Promise(resolve => setTimeout(resolve, this.minRequestInterval - timeSinceLastRequest));
      }

      this.translateWithAPI(request.text, request.targetLang)
        .then(result => {
          request.resolve(result);
          this.lastRequestTime = Date.now();
        })
        .catch(error => {
          // If rate limited, reject remaining requests
          if (error?.message?.toLowerCase().includes('rate limit')) {
            while (this.requestQueue.length > 0) {
              const queuedRequest = this.requestQueue.shift();
              if (queuedRequest) {
                queuedRequest.reject(error);
              }
            }
          }
          request.reject(error);
        })
        .finally(() => {
          this.activeRequests--;
          // Continue processing queue if not rate limited
          if (this.requestQueue.length > 0 && !this.isRateLimited()) {
            this.processQueue();
          }
        });
    }

    this.isProcessingQueue = false;
  }

  /**
   * Translate text using backend API (recommended - handles API keys securely)
   */
  private async translateWithAPI(
    text: string,
    targetLang: Language
  ): Promise<string> {
    try {
      logger.debug('[Translation] Calling API for:', { text: text.substring(0, 50), targetLang });
      const response = await apiClient.post<{
        success: boolean;
        data: {
          translatedText: string;
          cached: boolean;
        };
      }>('/translate', {
        text,
        targetLang,
      });

      logger.debug('[Translation] API response:', response);

      const data = response as unknown as { success: boolean; data: { translatedText: string; cached: boolean } };
      if (data.success && data.data?.translatedText) {
        return data.data.translatedText;
      }

      throw new Error('Invalid response from translation API');
    } catch (error: any) {
      logger.error('[Translation] API error:', error);
      
      // Check if it's a rate limit error
      if (error?.statusCode === 429 || error?.message?.toLowerCase().includes('too many requests')) {
        this.setRateLimited();
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      
      throw error;
    }
  }

  /**
   * Translate text using the configured engine
   */
  async translate(
    text: string,
    targetLang: Language,
    useCache: boolean = true
  ): Promise<string> {
    // Don't translate if already in target language
    if (targetLang === 'en') {
      return text;
    }

    // Check if rate limited
    if (this.isRateLimited()) {
      logger.warn('[Translation] Rate limited, returning original text');
      return text;
    }

    // Check cache first
    if (useCache) {
      const cacheKey = this.getCacheKey(text, targetLang);
      const cached = this.getCached(cacheKey);
      if (cached) {
        logger.debug('[Translation] Using cached translation');
        return cached;
      }
    }

    // Queue the request instead of making it immediately
    return new Promise<string>((resolve, reject) => {
      this.requestQueue.push({
        text,
        targetLang,
        resolve: (translated: string) => {
          // Save to cache
          const cacheKey = this.getCacheKey(text, targetLang);
          this.saveToCache(cacheKey, translated);
          resolve(translated);
        },
        reject: (error: Error) => {
          logger.error('Translation error:', error);
          // Fallback to original text on error
          resolve(text);
        }
      });

      // Start processing queue
      this.processQueue();
    });
  }

  /**
   * Translate multiple texts in batch
   */
  async translateBatch(
    texts: string[],
    targetLang: Language
  ): Promise<string[]> {
    // Check cache for all texts first
    const results: string[] = [];
    const textsToTranslate: { index: number; text: string }[] = [];

    texts.forEach((text, index) => {
      const cacheKey = this.getCacheKey(text, targetLang);
      const cached = this.getCached(cacheKey);
      if (cached) {
        results[index] = cached;
      } else {
        textsToTranslate.push({ index, text });
      }
    });

    // Translate remaining texts using backend API
    if (textsToTranslate.length > 0) {
      // Backend will handle static mode check
      try {
        const response = await apiClient.post<{
          success: boolean;
          data: {
            translatedTexts: string[];
            cached: boolean;
          };
        }>('/translate/batch', {
          texts: textsToTranslate.map(({ text }) => text),
          targetLang,
        });

        const batchData = response as unknown as { success: boolean; data: { translatedTexts: string[]; cached: boolean } };
        if (batchData.success && batchData.data) {
          textsToTranslate.forEach(({ index }, i) => {
            const translated = batchData.data.translatedTexts[i];
            results[index] = translated;
            // Cache the translation
            const cacheKey = this.getCacheKey(textsToTranslate[i].text, targetLang);
            this.saveToCache(cacheKey, translated);
          });
        } else {
          // Fallback to individual translations
          for (const { index, text } of textsToTranslate) {
            try {
              const translated = await this.translate(text, targetLang, false);
              results[index] = translated;
            } catch (error) {
              results[index] = text; // Fallback to original
            }
          }
        }
      } catch (error) {
        // Fallback to original texts
        textsToTranslate.forEach(({ index, text }) => {
          results[index] = text;
        });
      }
    }

    return results;
  }

  /**
   * Clear translation cache
   */
  clearCache(): void {
    this.cache = {};
    if (typeof window !== 'undefined') {
      localStorage.removeItem(this.cacheKey);
    }
  }

  /**
   * Clear rate limit state
   */
  clearRateLimit(): void {
    this.rateLimitedUntil = 0;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('translation_rate_limit');
    }
  }

  /**
   * Get cache size
   */
  getCacheSize(): number {
    return Object.keys(this.cache).length;
  }

  /**
   * Check if currently rate limited
   */
  getRateLimitStatus(): { isLimited: boolean; until: number } {
    return {
      isLimited: this.isRateLimited(),
      until: this.rateLimitedUntil
    };
  }
}

export const translationService = new TranslationService();
export default translationService;

