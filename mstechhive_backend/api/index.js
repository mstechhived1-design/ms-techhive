// Vercel serverless function entry point
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import errorHandler from '../middleware/errorHandler.js';
import logger from '../utils/logger.js';
import { apiLimiter } from '../middleware/rateLimiter.js';

// Load env vars
dotenv.config();

const app = express();

// Check if running in Vercel serverless environment
const isVercel = process.env.VERCEL === '1';

// Security middleware
app.use(helmet({
  contentSecurityPolicy: isVercel || process.env.NODE_ENV === 'production' ? undefined : false,
  crossOriginEmbedderPolicy: false,
}));

// CORS configuration for production
const getAllowedOrigins = () => {
  const origins = [
    process.env.FRONTEND_URL,
    process.env.NEXT_PUBLIC_FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null,
    // Production domains (.org and .com, both with and without www)
    'https://www.mstechive.org',
    'https://mstechive.org',
    'https://www.mstechhive.org',
    'https://mstechhive.org',
    'https://www.mstechhive.com',
    'https://mstechhive.com',
  ].filter(Boolean);

  // In development, add localhost origins
  if (process.env.NODE_ENV !== 'production') {
    origins.push('http://localhost:3000', 'http://localhost:3001');
  }

  return origins;
};

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = getAllowedOrigins();
    const isProduction = process.env.NODE_ENV === 'production';
    
    // Allow requests with no origin (like mobile apps, Postman, or server-to-server)
    if (!origin) {
      if (isProduction) {
        logger.warn('Request with no origin detected in production');
        // In production, allow no-origin for server-to-server requests
        return callback(null, true);
      }
      return callback(null, true);
    }
    
    // Check if origin is in allowed list
    if (allowedOrigins.some(allowed => origin === allowed || origin.startsWith(allowed))) {
      callback(null, true);
    } else if (!isProduction) {
      // In development, allow localhost and local network IP patterns
      if (origin.includes('localhost') || origin.includes('127.0.0.1') || origin.startsWith('http://192.168.') || origin.startsWith('http://10.') || /^http:\/\/172\.(1[6-9]|2[0-9]|3[0-1])\./.test(origin)) {
        callback(null, true);
      } else if (
        origin.includes('mstechive.org') ||
        origin.includes('mstechhive.org') ||
        origin.includes('.vercel.app')
      ) {
        // Also allow production domain testing in non-production environment mode
        callback(null, true);
      } else {
        logger.warn(`CORS blocked origin in development: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    } else {
      // In production, allow Vercel preview URLs and production domains
      if (origin.includes('.vercel.app') || 
          origin.includes('.vercel.sh') ||
          origin.includes('mstechive.org') ||
          origin.includes('mstechhive.org') ||
          origin.includes('mstechhive.com')) {
        logger.info(`Allowing origin: ${origin}`);
        callback(null, true);
      } else {
        logger.warn(`CORS blocked origin in production: ${origin}`);
        logger.warn(`Allowed origins: ${allowedOrigins.join(', ')}`);
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Length', 'X-Request-ID'],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
  optionsSuccessStatus: 204,
};

app.use(cors(corsOptions));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting - apply to all /api routes
app.use('/api', apiLimiter);

// Import database connection function
import connectDB from '../config/database.js';

// Connect to MongoDB (reuse connection if exists)
// For serverless functions, connection is established on first request
// This ensures connection is ready before handling requests
let dbConnectionPromise = null;

const initializeDatabase = async () => {
  // If already connected, return immediately
  if (mongoose.connection.readyState === 1) {
    logger.info('MongoDB already connected');
    return mongoose.connection;
  }

  // If connection is in progress, wait for it
  if (mongoose.connection.readyState === 2) {
    logger.info('MongoDB connection in progress, waiting...');
    if (dbConnectionPromise) {
      return dbConnectionPromise;
    }
  }

  // Check if MONGODB_URI is set
  if (!process.env.MONGODB_URI) {
    const error = new Error('MONGODB_URI is not set in environment variables');
    logger.error('❌ MongoDB Configuration Error:', error.message);
    logger.error('Please set MONGODB_URI in Vercel environment variables');
    throw error;
  }

  // Create new connection promise
  dbConnectionPromise = (async () => {
    try {
      logger.info('Initializing MongoDB connection...');
      const connection = await connectDB();
      logger.info('✅ MongoDB connection initialized for serverless function');
      return connection;
    } catch (error) {
      logger.error(`❌ MongoDB connection error: ${error.message}`);
      logger.error('Connection details:', {
        hasUri: !!process.env.MONGODB_URI,
        uriPrefix: process.env.MONGODB_URI?.substring(0, 20) + '...',
        readyState: mongoose.connection.readyState,
      });
      
      // Provide helpful error message
      if (error.message.includes('buffering') || error.message.includes('timeout')) {
        logger.error('');
        logger.error('🔧 TROUBLESHOOTING:');
        logger.error('1. Check MONGODB_URI is set correctly in Vercel');
        logger.error('2. Verify MongoDB Atlas Network Access allows all IPs (0.0.0.0/0)');
        logger.error('3. Check MongoDB Atlas database user has correct permissions');
        logger.error('4. Verify connection string format: mongodb+srv://user:pass@cluster.mongodb.net/dbname');
      }
      
      // Reset promise so it can be retried
      dbConnectionPromise = null;
      throw error;
    }
  })();

  return dbConnectionPromise;
};

// Middleware to ensure database connection before handling requests
app.use(async (req, res, next) => {
  // Skip for health check and root routes
  if (req.path === '/health' || req.path === '/api/health' || req.path === '/' || req.path === '/api') {
    return next();
  }

  // Ensure database is connected
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    // If connection fails, return error response
    logger.error('Database connection failed for request:', {
      path: req.path,
      method: req.method,
      error: error.message,
      stack: error.stack,
    });
    return res.status(503).json({
      success: false,
      error: 'Database connection unavailable',
      message: 'Please check MongoDB configuration. See logs for details.',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Initialize database connection on module load (non-blocking)
initializeDatabase().catch((error) => {
  logger.warn('Initial database connection attempt failed, will retry on first request:', error.message);
});

// Import routes
import routes from '../routes/index.js';

// Mount routes at /api
// Routes are defined relative to /api, so /api/auth, /api/jobs, etc.
app.use('/api', routes);

// Health check route at /api/health (routes file also has one, but this is a fallback)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    platform: isVercel ? 'vercel' : 'server',
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// Root route for Vercel (when accessing the function directly)
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    platform: isVercel ? 'vercel' : 'server',
    endpoints: {
      health: '/api/health',
      api: '/api',
    },
  });
});

// Catch-all for /api root
app.get('/api', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'API Server is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    platform: isVercel ? 'vercel' : 'server',
    endpoints: {
      health: '/api/health',
      auth: '/api/auth',
      jobs: '/api/jobs',
      products: '/api/products',
      projects: '/api/projects',
    },
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Export handler for Vercel serverless functions
// For Express apps, we can export the app directly
// Vercel will handle the (req, res) signature automatically
export default app;
