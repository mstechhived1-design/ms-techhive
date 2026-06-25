# Backend Translation API Setup

## Environment Variables

Add these to your `backend/.env` file:

### For Google Cloud Translation API:
```env
TRANSLATE_ENGINE=google
TRANSLATE_API_KEY=your_google_api_key_here
GOOGLE_PROJECT_ID=your_project_id_here
```

### For Yandex Translate API:
```env
TRANSLATE_ENGINE=yandex
TRANSLATE_API_KEY=your_yandex_api_key_here
```

### For Static Mode (Default):
```env
TRANSLATE_ENGINE=static
```

## API Endpoints

### POST `/api/translate`
Translate a single text.

**Request Body:**
```json
{
  "text": "Hello World",
  "targetLang": "hi"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "translatedText": "नमस्ते दुनिया",
    "cached": false
  }
}
```

### POST `/api/translate/batch`
Translate multiple texts in batch.

**Request Body:**
```json
{
  "texts": ["Hello", "World"],
  "targetLang": "hi"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "translatedTexts": ["नमस्ते", "दुनिया"],
    "cached": false
  }
}
```

## Caching

- Translations are cached in-memory on the server
- Cache limit: 1000 translations (FIFO)
- Cache persists for the server session
- For production, consider using Redis for distributed caching

## Supported Languages

- `en` - English
- `te` - Telugu (తెలుగు)
- `hi` - Hindi (हिन्दी)
- `ta` - Tamil (தமிழ்)
- `kn` - Kannada (ಕನ್ನಡ)
- `ml` - Malayalam (മലയാളം)

