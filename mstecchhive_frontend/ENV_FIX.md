# Environment Variables Fix for Vercel

## Problem
The frontend is still connecting to `localhost:5001` instead of your Vercel backend URL.

## Solution

### Step 1: Set Environment Variables in Vercel

Go to your Vercel Dashboard → Your Frontend Project → Settings → Environment Variables

Add these variables for **Production**, **Preview**, and **Development**:

```env
NEXT_PUBLIC_API_URL=https://mstechhive-backend.vercel.app/api
NEXT_PUBLIC_BACKEND_URL=https://mstechhive-backend.vercel.app
NEXT_PUBLIC_FRONTEND_URL=https://your-frontend-domain.vercel.app
NODE_ENV=production
```

**Important:**
- Replace `mstechhive-backend.vercel.app` with your actual backend URL
- Replace `your-frontend-domain.vercel.app` with your actual frontend URL
- Make sure to set these for **all environments** (Production, Preview, Development)

### Step 2: Redeploy

After setting environment variables, you **MUST** redeploy:

1. Go to Vercel Dashboard → Your Project → Deployments
2. Click the "..." menu on the latest deployment
3. Click "Redeploy"
4. Or push a new commit to trigger a new deployment

**Why?** Next.js environment variables are baked into the build at build time. They are NOT available at runtime. You must rebuild after adding/changing them.

### Step 3: Verify

After redeployment, check the browser console. You should see:

```
✅ Environment Configuration: {
  apiUrl: "https://mstechhive-backend.vercel.app/api",
  frontendUrl: "https://your-frontend-domain.vercel.app",
  ...
}
```

If you still see `localhost:5001`, the environment variables are not set correctly.

## Troubleshooting

### Still seeing localhost?

1. **Check Vercel Dashboard:**
   - Settings → Environment Variables
   - Verify variables are set for the correct environment
   - Check for typos in variable names (must be exact: `NEXT_PUBLIC_API_URL`)

2. **Redeploy:**
   - Environment variables are only included at BUILD TIME
   - You must redeploy after adding/changing them

3. **Check Build Logs:**
   - Go to Deployments → Latest → Build Logs
   - Look for environment variable warnings

4. **Verify Variable Names:**
   - Must start with `NEXT_PUBLIC_` to be available in the browser
   - Case-sensitive
   - No spaces or special characters

### Socket.IO Connection Errors

Socket.IO is trying to connect to localhost. This is expected if:
- Socket.IO is not configured on your backend (serverless functions don't support persistent connections)
- The socket URL is not set

**Solution:** Socket.IO will be automatically disabled if the URL is localhost in production. This is normal for serverless backends.

### 405 Method Not Allowed

The `/auth/login` endpoint expects POST, not GET. Make sure your frontend is making a POST request.

## Quick Checklist

- [ ] Set `NEXT_PUBLIC_API_URL` in Vercel
- [ ] Set `NEXT_PUBLIC_BACKEND_URL` in Vercel  
- [ ] Set `NEXT_PUBLIC_FRONTEND_URL` in Vercel
- [ ] Set variables for Production, Preview, and Development
- [ ] Redeployed the frontend
- [ ] Verified in browser console (no localhost URLs)
- [ ] Tested API calls work

## Example Vercel Environment Variables

```
Production:
NEXT_PUBLIC_API_URL=https://mstechhive-backend.vercel.app/api
NEXT_PUBLIC_BACKEND_URL=https://mstechhive-backend.vercel.app
NEXT_PUBLIC_FRONTEND_URL=https://mstechhive-frontend.vercel.app
NODE_ENV=production

Preview:
NEXT_PUBLIC_API_URL=https://mstechhive-backend.vercel.app/api
NEXT_PUBLIC_BACKEND_URL=https://mstechhive-backend.vercel.app
NEXT_PUBLIC_FRONTEND_URL=https://mstechhive-frontend-git-branch.vercel.app
NODE_ENV=production

Development:
NEXT_PUBLIC_API_URL=http://localhost:5001/api
NEXT_PUBLIC_BACKEND_URL=http://localhost:5001
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

