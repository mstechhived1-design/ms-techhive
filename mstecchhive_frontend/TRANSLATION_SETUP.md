# Translation API Setup Guide

This application supports both **static translations** (default) and **API-based translations** using Google Cloud Translation API or Yandex Translate.

## Architecture

The translation system uses a **backend API** approach for security:
- ✅ API keys stay on the server (never exposed to client)
- ✅ No CORS issues
- ✅ Better rate limiting and caching
- ✅ Centralized translation management
- ✅ Server-side caching reduces API costs

**Important**: All API keys are stored in `backend/.env`, NOT in frontend environment variables!

## Current System

- **Static Translations**: Pre-translated content stored in `LanguageContext.tsx`
  - ✅ Free
  - ✅ Instant (no API calls)
  - ✅ Works offline
  - ❌ Requires manual translation updates

- **API Translations**: Real-time translation using cloud services
  - ✅ Automatic translation
  - ✅ Always up-to-date
  - ✅ Supports dynamic content
  - ❌ Requires API keys
  - ❌ Costs money (per character)
  - ❌ Requires internet connection

## Hybrid Approach

The system uses a **hybrid approach**:
- **Static translations** (`t()` function) for UI elements, buttons, labels
- **API translations** (`translateDynamic()` function) for dynamic content like:
  - Job descriptions
  - User-generated content
  - Blog posts
  - Dynamic text from database

## Setup Instructions

### Option 1: Google Cloud Translation API

1. **Create a Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing one

2. **Enable Translation API**
   - Navigate to "APIs & Services" > "Library"
   - Search for "Cloud Translation API"
   - Click "Enable"

3. **Create API Key**
   - Go to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "API Key"
   - Copy your API key

4. **Set Backend Environment Variables** (in `backend/.env`)
   ```env
   TRANSLATE_ENGINE=google
   TRANSLATE_API_KEY=your_api_key_here
   GOOGLE_PROJECT_ID=your_project_id_here
   ```

   **Note**: API keys are stored in backend `.env` for security, not in frontend!

5. **Pricing**: $20 per million characters translated

### Option 2: Yandex Translate API

1. **Get API Key**
   - Go to [Yandex Translate](https://translate.yandex.com/developers/keys)
   - Sign up or log in
   - Create a new API key

2. **Set Backend Environment Variables** (in `backend/.env`)
   ```env
   TRANSLATE_ENGINE=yandex
   TRANSLATE_API_KEY=your_api_key_here
   ```

   **Note**: API keys are stored in backend `.env` for security, not in frontend!

3. **Pricing**: 
   - Free tier: 1 million characters per day
   - Commercial: $15 per million characters

### Option 3: Static Mode (Default)

If you don't set any environment variables in the backend, the system will use static translations:
```env
TRANSLATE_ENGINE=static
```

**Note**: No frontend environment variables needed for translation API - everything is handled by the backend!

## Usage Examples

### Static Translations (UI Elements)
```tsx
import { useLanguage } from '@/contexts/LanguageContext';

function MyComponent() {
  const { t } = useLanguage();
  
  return <button>{t('getStarted')}</button>;
}
```

### API Translations (Dynamic Content)
```tsx
import { useLanguage } from '@/contexts/LanguageContext';
import { useTranslation } from '@/hooks/useTranslation';

function JobDescription({ description }: { description: string }) {
  const { language } = useLanguage();
  const { translatedText, isLoading } = useTranslation(description);
  
  if (isLoading) return <div>Translating...</div>;
  
  return <p>{translatedText}</p>;
}
```

### Direct API Call
```tsx
import { useLanguage } from '@/contexts/LanguageContext';

function MyComponent() {
  const { translateDynamic } = useLanguage();
  
  const handleTranslate = async () => {
    const translated = await translateDynamic('Hello World');
    console.log(translated);
  };
}
```

## Caching

Translations are automatically cached in localStorage to reduce API calls and costs. The cache key format is: `{text}_{language}`.

To clear cache:
```tsx
import { translationService } from '@/lib/services/translation.service';

translationService.clearCache();
```

## Best Practices

1. **Use static translations** for:
   - Navigation items
   - Button labels
   - Form labels
   - Common UI text

2. **Use API translations** for:
   - Job descriptions
   - Blog content
   - User-generated content
   - Dynamic content from database

3. **Cache translations** to reduce costs:
   - Already implemented automatically
   - Cache persists in localStorage

4. **Monitor API usage**:
   - Set up billing alerts in Google Cloud / Yandex
   - Check translation cache size regularly

## Troubleshooting

### Translations not working?
1. Check environment variables are set correctly
2. Verify API key is valid
3. Check browser console for errors
4. Ensure API is enabled in cloud console

### High costs?
1. Enable caching (already enabled by default)
2. Use static translations for common UI elements
3. Consider pre-translating frequently accessed content

### API errors?
1. Check API quota limits
2. Verify API key permissions
3. Check network connectivity
4. Review API service status

