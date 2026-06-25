import asyncHandler from '../middleware/asyncHandler.js';
import axios from 'axios';

// Translation cache (in-memory, could be moved to Redis for production)
const translationCache = new Map();

/**
 * Generate cache key
 */
function getCacheKey(text, targetLang) {
  return `${text}_${targetLang}`;
}

/**
 * Translate using Google Cloud Translation API
 */
async function translateWithGoogle(text, targetLang, apiKey) {
  const languageMap = {
    en: 'en',
    te: 'te',
    hi: 'hi',
    ta: 'ta',
    kn: 'kn',
    ml: 'ml',
  };

  const targetLanguageCode = languageMap[targetLang] || 'en';

  const response = await axios.post(
    `https://translation.googleapis.com/language/translate/v2?key=${apiKey}`,
    {
      q: text,
      target: targetLanguageCode,
      format: 'text',
    },
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );

  return response.data.data.translations[0].translatedText;
}

/**
 * Translate using Yandex Translate API
 */
async function translateWithYandex(text, targetLang, apiKey) {
  const languageMap = {
    en: 'en',
    te: 'te',
    hi: 'hi',
    ta: 'ta',
    kn: 'kn',
    ml: 'ml',
  };

  const targetLanguageCode = languageMap[targetLang] || 'en';

  const response = await axios.post(
    `https://translate.yandex.net/api/v1.5/tr.json/translate`,
    null,
    {
      params: {
        key: apiKey,
        lang: `en-${targetLanguageCode}`,
        text: text,
      },
    }
  );

  return response.data.text[0];
}

// @desc    Translate text using API
// @route   POST /api/translate
// @access  Public
export const translate = asyncHandler(async (req, res) => {
  const { text, targetLang } = req.body;

  if (!text || !targetLang) {
    return res.status(400).json({
      success: false,
      error: 'Text and targetLang are required',
    });
  }

  // Don't translate if English
  if (targetLang === 'en') {
    return res.status(200).json({
      success: true,
      data: {
        translatedText: text,
        cached: false,
      },
    });
  }

  // Check cache
  const cacheKey = getCacheKey(text, targetLang);
  if (translationCache.has(cacheKey)) {
    return res.status(200).json({
      success: true,
      data: {
        translatedText: translationCache.get(cacheKey),
        cached: true,
      },
    });
  }

  const engine = process.env.TRANSLATE_ENGINE || 'static';
  const apiKey = process.env.TRANSLATE_API_KEY;

  // If static mode or no API key, return original text
  if (engine === 'static' || !apiKey) {
    return res.status(200).json({
      success: true,
      data: {
        translatedText: text,
        cached: false,
      },
    });
  }

  try {
    let translatedText;

    switch (engine) {
      case 'google':
        translatedText = await translateWithGoogle(text, targetLang, apiKey);
        break;
      case 'yandex':
        translatedText = await translateWithYandex(text, targetLang, apiKey);
        break;
      default:
        translatedText = text;
    }

    // Cache the translation
    translationCache.set(cacheKey, translatedText);

    // Limit cache size (keep last 1000 translations)
    if (translationCache.size > 1000) {
      const firstKey = translationCache.keys().next().value;
      translationCache.delete(firstKey);
    }

    res.status(200).json({
      success: true,
      data: {
        translatedText,
        cached: false,
      },
    });
  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({
      success: false,
      error: error.response?.data?.error?.message || error.message || 'Translation failed',
    });
  }
});

// @desc    Translate multiple texts in batch
// @route   POST /api/translate/batch
// @access  Public
export const translateBatch = asyncHandler(async (req, res) => {
  const { texts, targetLang } = req.body;

  if (!texts || !Array.isArray(texts) || !targetLang) {
    return res.status(400).json({
      success: false,
      error: 'Texts array and targetLang are required',
    });
  }

  // Don't translate if English
  if (targetLang === 'en') {
    return res.status(200).json({
      success: true,
      data: {
        translatedTexts: texts,
        cached: false,
      },
    });
  }

  const engine = process.env.TRANSLATE_ENGINE || 'static';
  const apiKey = process.env.TRANSLATE_API_KEY;

  // If static mode or no API key, return original texts
  if (engine === 'static' || !apiKey) {
    return res.status(200).json({
      success: true,
      data: {
        translatedTexts: texts,
        cached: false,
      },
    });
  }

  try {
    const results = [];
    const textsToTranslate = [];

    // Check cache for each text
    texts.forEach((text, index) => {
      const cacheKey = getCacheKey(text, targetLang);
      if (translationCache.has(cacheKey)) {
        results[index] = translationCache.get(cacheKey);
      } else {
        textsToTranslate.push({ index, text });
      }
    });

    // Translate remaining texts
    for (const { index, text } of textsToTranslate) {
      try {
        let translatedText;
        switch (engine) {
          case 'google':
            translatedText = await translateWithGoogle(text, targetLang, apiKey);
            break;
          case 'yandex':
            translatedText = await translateWithYandex(text, targetLang, apiKey);
            break;
          default:
            translatedText = text;
        }

        results[index] = translatedText;
        const cacheKey = getCacheKey(text, targetLang);
        translationCache.set(cacheKey, translatedText);
      } catch (error) {
        console.error(`Translation error for text ${index}:`, error);
        results[index] = text; // Fallback to original
      }
    }

    res.status(200).json({
      success: true,
      data: {
        translatedTexts: results,
        cached: false,
      },
    });
  } catch (error) {
    console.error('Batch translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Batch translation failed',
    });
  }
});

