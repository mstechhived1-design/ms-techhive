import 'dotenv/config';
import dns from 'dns';

// Ensure IPv4 preference and reliable public DNS resolvers on Windows
dns.setDefaultResultOrder('ipv4first');
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
} catch {}
import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import morgan from "morgan";
import helmet from "helmet";
import compression from "compression";
import mongoose from "mongoose";
import connectDB from "./config/database.js";
import payrollRoutes from './routes/payroll.js';
import taskRoutes from './routes/tasks.js';

import workStatusRoutes from './routes/workStatus.js';
import salaryRoutes from './routes/salary.js';
import advanceRoutes from './routes/advance.js';

import shiftRoutes from './routes/shifts.js';
import invoiceRoutes from './invoice_system/routes/invoiceRoutes.js';
import errorHandler from "./middleware/errorHandler.js";
import logger from "./utils/logger.js";
import { apiLimiter } from './middleware/rateLimiter.js';
import { startJobExpirationScheduler } from './utils/jobScheduler.js';

// Initialize express app
const app = express();

// Create HTTP server
const server = http.createServer(app);

// CORS origin checker logic shared between Socket.io and Express
const checkOrigin = (origin, callback) => {
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    process.env.NEXT_PUBLIC_FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : null,
    'https://www.mstechive.org',
    'https://mstechive.org',
    'https://www.mstechhive.org',
    'https://mstechhive.org',
    'https://www.mstechhive.com', // Keeping old ones just in case
    'https://mstechhive.com',
  ].filter(Boolean);
  
  if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.push('http://localhost:3000', 'http://localhost:3001');
  }

  const isProduction = process.env.NODE_ENV === 'production';
  
  if (!origin) {
    if (isProduction) {
      logger.warn('Request with no origin detected in production');
      return callback(null, true);
    }
    return callback(null, true);
  }
  
  // Exact match
  if (allowedOrigins.includes(origin)) {
    return callback(null, true);
  }

  // Check if it's a valid Vercel deployment/preview URL
  const vercelPattern = /^https:\/\/([a-zA-Z0-9-]+-)*[a-zA-Z0-9-]+\.vercel\.(app|sh)$/;
  if (vercelPattern.test(origin)) {
    logger.info(`Allowing Vercel origin: ${origin}`);
    return callback(null, true);
  }

  if (!isProduction) {
    // Precise local IP and localhost check
    const localPattern = /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/;
    if (localPattern.test(origin)) {
      return callback(null, true);
    }
    logger.warn(`CORS blocked origin in development: ${origin}`);
    callback(new Error('Not allowed by CORS'));
  } else {
    logger.warn(`CORS blocked origin in production: ${origin}`);
    callback(new Error('Not allowed by CORS'));
  }
};

const io = new Server(server, {
  cors: {
    origin: checkOrigin,
    credentials: true,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Authorization"]
  },
  transports: ['polling', 'websocket'], // Try polling first, then websocket
  allowEIO3: true,
  pingTimeout: 60000,
  pingInterval: 25000
});

// Attach io to app for use in routes
app.set('io', io);

// Middleware to attach io to requests
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Security middleware with production settings
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: [
        "'self'",
        process.env.FRONTEND_URL || "http://localhost:3000",
        process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000",
      ].filter(Boolean),
    },
  },
  crossOriginEmbedderPolicy: false, // Allow embedding for Socket.io
}));

// CORS configuration for production
const corsOptions = {
  origin: checkOrigin,
  credentials: true,
  optionsSuccessStatus: 204,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Length', 'X-Request-ID'],
  maxAge: 86400, // 24 hours
  preflightContinue: false,
};

app.use(cors(corsOptions));

// Body parser middleware with increased limits for file uploads
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
} else {
  // Production logging - use combined format
  app.use(morgan("combined", {
    skip: (req, res) => res.statusCode < 400, // Only log errors in production
  }));
}

// Apply rate limiting to all API routes
app.use("/api", apiLimiter);

// Routes
import routes from "./routes/index.js";
app.use('/api', routes);
app.use('/api/payroll', payrollRoutes);
app.use('/api/tasks', taskRoutes);

app.use('/api/work-status', workStatusRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/advance', advanceRoutes);

app.use('/api/shifts', shiftRoutes);
app.use('/api/invoices', invoiceRoutes);

// Root route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to the API",
    version: "1.0.0",
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Error handler middleware (must be last)
app.use(errorHandler);

// Socket.io connection handling
io.on('connection', (socket) => {
  logger.debug(`Client connected: ${socket.id}`);

  // Join admin room for real-time updates
  socket.on('admin:join', () => {
    socket.join('admin');
    logger.debug(`Admin joined: ${socket.id}`);
  });

  // Employee joining their specific room for direct messages/tasks
  socket.on('employee:join', (employeeId) => {
    socket.join(`user_${employeeId}`);
    logger.debug(`Employee joined room user_${employeeId}: ${socket.id}`);
  });

  socket.on('disconnect', () => {
    logger.debug(`Client disconnected: ${socket.id}`);
  });
});

const PORT = process.env.PORT || 5001;

// Start server only after database connection is established
const startServer = async () => {
  try {
    // Connect to database first
    await connectDB();
    
    // Start server after successful database connection
    server.listen(PORT, () => {
      logger.info(
        `Server running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`
      );
      logger.info(`Socket.io server initialized`);
      logger.info(`MongoDB connection established`);
      
      // Start job expiration scheduler
      startJobExpirationScheduler();
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
startServer();

// Handle unhandled promise rejections
process.on("unhandledRejection", (err, promise) => {
  logger.error(`Unhandled Promise Rejection: ${err.message}`, err);
  // Close server & exit process
  server.close(() => {
    logger.info("Server closed due to unhandled rejection");
    process.exit(1);
  });
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
  logger.error(`Uncaught Exception: ${err.message}`, err);
  process.exit(1);
});

// Graceful shutdown
process.on("SIGTERM", () => {
  logger.info("SIGTERM signal received: closing HTTP server");
  server.close(() => {
    logger.info("HTTP server closed");
    mongoose.connection.close(false, () => {
      logger.info("MongoDB connection closed");
      process.exit(0);
    });
  });
});
