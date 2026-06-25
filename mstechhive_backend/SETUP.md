# Backend Setup Guide

## MongoDB Setup

### Option 1: Local MongoDB Installation

#### macOS (using Homebrew)
```bash
# Install MongoDB
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community

# Check if MongoDB is running
brew services list
```

#### Linux (Ubuntu/Debian)
```bash
# Install MongoDB
sudo apt-get update
sudo apt-get install -y mongodb

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod

# Check status
sudo systemctl status mongod
```

#### Windows
1. Download MongoDB from https://www.mongodb.com/try/download/community
2. Install and start MongoDB service
3. Or use MongoDB Compass (GUI tool)

### Option 2: MongoDB Atlas (Cloud - Recommended)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a new cluster (free tier available)
4. Get your connection string
5. Update `.env` file:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mstechhive
   ```

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```

3. **Update `.env` with your MongoDB URI:**
   ```env
   MONGODB_URI=mongodb://localhost:27017/mstechhive
   # Or for MongoDB Atlas:
   # MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/mstechhive
   ```

4. **Start MongoDB** (if using local installation)

5. **Seed admin user:**
   ```bash
   npm run seed:admin
   ```

6. **Start the server:**
   ```bash
   npm run dev
   ```

## Admin Credentials

After seeding, use these credentials to login at `/mstechhive/login`:
- **Email:** admin@mstechhive.com
- **Password:** MSDEV0204

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running: `brew services list` (macOS) or `sudo systemctl status mongod` (Linux)
- Check MongoDB URI in `.env` file
- Verify MongoDB is listening on port 27017
- For MongoDB Atlas, check network access and credentials

### Port Already in Use
- Change PORT in `.env` file
- Or stop the process using the port

