# Environment Variables Setup

## Quick Start

1. **Copy the example file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` with your values:**
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5001/api
   NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
   NODE_ENV=development
   ```

3. **Restart your dev server** after making changes

## Environment Variables

### Required Variables

- `NEXT_PUBLIC_API_URL` - Backend API URL
  - Development: `http://localhost:5001/api`
  - Production: `https://your-backend.vercel.app/api`

- `NEXT_PUBLIC_FRONTEND_URL` - Frontend URL
  - Development: `http://localhost:3000`
  - Production: `https://your-frontend.vercel.app`

### Optional Variables

- `NEXT_PUBLIC_SOCKET_URL` - Socket.IO server URL (if different from API URL)
- `NEXT_PUBLIC_ENABLE_ANALYTICS` - Enable analytics (true/false)
- `NEXT_PUBLIC_ENABLE_DEBUG` - Enable debug logging (true/false)

## Usage in Code

Use the centralized `env` config:

```typescript
import { env } from '@/lib/config/env';

// Access environment variables
const apiUrl = env.apiUrl;
const isDevelopment = env.isDevelopment;
```

## Important Notes

1. **NEXT_PUBLIC_ prefix**: Only variables with this prefix are available in the browser
2. **Restart required**: Changes to `.env` require restarting the dev server
3. **Git ignore**: `.env` is in `.gitignore` - never commit it
4. **Vercel**: Set environment variables in Vercel dashboard for production

## Environment Detection

The app automatically detects:
- **Development**: `NODE_ENV=development` or not set
- **Production**: `NODE_ENV=production`
- **Vercel**: Automatically detected via `VERCEL` env var

## Troubleshooting

### API calls failing
- Check `NEXT_PUBLIC_API_URL` is correct
- Verify backend is running (development)
- Check CORS settings (production)

### Environment variables not working
- Ensure `NEXT_PUBLIC_` prefix for browser variables
- Restart dev server after changes
- Check variable names (case-sensitive)
- Verify `.env` file exists in frontend directory

