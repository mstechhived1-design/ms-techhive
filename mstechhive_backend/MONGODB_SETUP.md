# MongoDB Atlas Setup for Vercel

## Problem
You're getting: `Operation users.findOne() buffering timed out after 10000ms`

This means MongoDB connection is failing. Here's how to fix it.

## Step 1: Set MONGODB_URI in Vercel

1. Go to **Vercel Dashboard** → Your Backend Project → **Settings** → **Environment Variables**
2. Add:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/dbname
   ```
3. Replace with your actual MongoDB Atlas connection string
4. Set for **Production**, **Preview**, and **Development**

## Step 2: MongoDB Atlas Network Access

1. Go to **MongoDB Atlas Dashboard**
2. Click **Network Access** (left sidebar)
3. Click **Add IP Address**
4. Click **Allow Access from Anywhere** (or add `0.0.0.0/0`)
5. Click **Confirm**

**Important:** Vercel uses dynamic IPs, so you must allow all IPs or the connection will fail.

## Step 3: MongoDB Atlas Database User

1. Go to **MongoDB Atlas Dashboard**
2. Click **Database Access** (left sidebar)
3. Create a database user (if you don't have one):
   - Click **Add New Database User**
   - Choose **Password** authentication
   - Set username and password (save these!)
   - Set privileges: **Read and write to any database**
   - Click **Add User**

## Step 4: Get Connection String

1. Go to **MongoDB Atlas Dashboard**
2. Click **Database** (left sidebar)
3. Click **Connect** on your cluster
4. Choose **Connect your application**
5. Copy the connection string
6. Replace `<password>` with your database user password
7. Replace `<dbname>` with your database name (e.g., `mstechhive`)

**Format:**
```
mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority
```

## Step 5: Verify Connection String

Your connection string should look like:
```
mongodb+srv://myuser:mypassword@cluster0.abc123.mongodb.net/mstechhive?retryWrites=true&w=majority
```

**Common Issues:**
- ❌ Missing `mongodb+srv://` prefix
- ❌ Password contains special characters (URL encode them: `@` → `%40`, `#` → `%23`)
- ❌ Wrong database name
- ❌ Network access not configured

## Step 6: Test Connection

After setting `MONGODB_URI` in Vercel:

1. **Redeploy** your backend (required!)
2. Check Vercel function logs:
   - Go to **Deployments** → Latest → **Function Logs**
   - Look for: `✅ MongoDB Connected: cluster0.xxx.mongodb.net`
3. Test the health endpoint:
   ```bash
   curl https://your-backend.vercel.app/api/health
   ```
   Should show: `"mongodb": "connected"`

## Troubleshooting

### Still Getting Timeout?

1. **Check MONGODB_URI is set:**
   - Vercel Dashboard → Settings → Environment Variables
   - Verify it's set for the correct environment

2. **Check Network Access:**
   - MongoDB Atlas → Network Access
   - Must allow `0.0.0.0/0` (all IPs)

3. **Check Database User:**
   - MongoDB Atlas → Database Access
   - User must have read/write permissions

4. **Check Connection String:**
   - Must start with `mongodb+srv://`
   - Password must be URL encoded if it has special characters
   - Database name must exist

5. **Check Vercel Logs:**
   - Look for specific error messages
   - Check if connection is being attempted

### Common Errors

**"buffering timed out"**
- MongoDB Atlas network access not configured
- Connection string is wrong
- Database user doesn't have permissions

**"authentication failed"**
- Wrong password in connection string
- Password needs URL encoding
- Database user doesn't exist

**"getaddrinfo ENOTFOUND"**
- Connection string format is wrong
- Cluster name is incorrect

## Quick Checklist

- [ ] MONGODB_URI set in Vercel environment variables
- [ ] MongoDB Atlas Network Access allows all IPs (0.0.0.0/0)
- [ ] Database user created with read/write permissions
- [ ] Connection string format is correct
- [ ] Password is URL encoded if needed
- [ ] Backend redeployed after setting MONGODB_URI
- [ ] Checked Vercel function logs for connection status

## Need Help?

1. Check Vercel function logs for specific error messages
2. Test connection string locally first
3. Verify MongoDB Atlas cluster is running
4. Check MongoDB Atlas status page for outages

