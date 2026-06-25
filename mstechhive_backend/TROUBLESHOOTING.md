# Troubleshooting Vercel Deployment

## Common Issues and Solutions

### 1. "Cannot find module" or Import Errors

**Symptoms:**
- Build fails with module not found errors
- Runtime errors about missing imports

**Solutions:**
- Ensure all imports use `.js` extension for relative imports
- Check that `"type": "module"` is in `package.json`
- Verify all dependencies are in `package.json` (not just devDependencies)

### 2. Route Not Found (404)

**Symptoms:**
- Accessing `/api` returns 404
- Routes not working

**Solutions:**
- Check `vercel.json` rewrites configuration
- Ensure routes are mounted correctly in `api/index.js`
- Verify the function path matches in `vercel.json`

**Test URLs:**
- `https://your-backend.vercel.app/` - Should return API info
- `https://your-backend.vercel.app/api` - Should return API info
- `https://your-backend.vercel.app/api/health` - Should return health check

### 3. Database Connection Errors

**Symptoms:**
- MongoDB connection fails
- "MongoServerError" in logs

**Solutions:**
- Verify `MONGODB_URI` is set in Vercel environment variables
- Check MongoDB Atlas network access (allow all IPs or Vercel IPs)
- Ensure connection string format is correct: `mongodb+srv://user:pass@cluster.mongodb.net/dbname`
- Check MongoDB user permissions

### 4. CORS Errors

**Symptoms:**
- Frontend can't access backend API
- CORS policy errors in browser console

**Solutions:**
- Set `FRONTEND_URL` and `NEXT_PUBLIC_FRONTEND_URL` in Vercel environment variables
- Ensure URLs match exactly (including `https://`)
- Check backend logs for CORS warnings
- Verify CORS configuration in `api/index.js`

### 5. Environment Variables Not Working

**Symptoms:**
- Variables undefined at runtime
- Default values being used

**Solutions:**
- Set variables in Vercel Dashboard → Settings → Environment Variables
- Ensure variables are set for correct environment (Production, Preview, Development)
- Redeploy after adding new variables
- Check variable names match exactly (case-sensitive)

### 6. Function Timeout

**Symptoms:**
- Requests timeout after 10 seconds
- "Function execution exceeded timeout"

**Solutions:**
- Increase `maxDuration` in `vercel.json` (max 60s for Pro, 10s for Hobby)
- Optimize database queries
- Add connection pooling
- Check for slow operations

### 7. Memory Errors

**Symptoms:**
- "Out of memory" errors
- Function crashes

**Solutions:**
- Increase `memory` in `vercel.json` (1024, 1152, 1280, 1408, 1536, 1792, 2048, 2560, 3008 MB)
- Optimize code to use less memory
- Check for memory leaks

## Debugging Steps

### 1. Check Vercel Logs

1. Go to Vercel Dashboard
2. Select your project
3. Go to "Deployments"
4. Click on the latest deployment
5. Check "Function Logs" tab

### 2. Test Health Endpoint

```bash
curl https://your-backend.vercel.app/api/health
```

Should return:
```json
{
  "success": true,
  "message": "Server is running",
  "platform": "vercel",
  "mongodb": "connected"
}
```

### 3. Check Environment Variables

In Vercel Dashboard:
1. Settings → Environment Variables
2. Verify all required variables are set
3. Check they're set for the correct environment

### 4. Verify Routes

Test each endpoint:
```bash
# Health check
curl https://your-backend.vercel.app/api/health

# API root
curl https://your-backend.vercel.app/api

# Specific route (example)
curl https://your-backend.vercel.app/api/auth/login
```

## Required Environment Variables

### Backend

```env
NODE_ENV=production
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret-key
FRONTEND_URL=https://your-frontend.vercel.app
NEXT_PUBLIC_FRONTEND_URL=https://your-frontend.vercel.app
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### Frontend

```env
NEXT_PUBLIC_API_URL=https://your-backend.vercel.app/api
NEXT_PUBLIC_FRONTEND_URL=https://your-frontend.vercel.app
NEXT_PUBLIC_BACKEND_URL=https://your-backend.vercel.app
NODE_ENV=production
```

## Quick Fixes

### Redeploy
```bash
cd backend
vercel --prod --force
```

### Check Function Logs
```bash
vercel logs
```

### Local Testing
```bash
# Test serverless function locally
vercel dev
```

## Still Having Issues?

1. Check Vercel deployment logs
2. Verify all environment variables
3. Test endpoints individually
4. Check MongoDB connection
5. Review CORS configuration
6. Verify routes are mounted correctly

