import mongoose from 'mongoose';
import logger from '../utils/logger.js';

/**
 * Connect to MongoDB Database
 * Establishes connection with proper error handling and reconnection logic
 */
const connectDB = async () => {
  // Check if already connected
  if (mongoose.connection.readyState === 1) {
    logger.info('MongoDB already connected');
    return mongoose.connection;
  }

  // Check if connection string is provided
  if (!process.env.MONGODB_URI) {
    logger.error('MONGODB_URI is not defined in environment variables');
    throw new Error('MongoDB connection string is missing');
  }

  try {
    // Check if running in serverless (Vercel)
    const isServerless = process.env.VERCEL === '1';
    
    const options = {
      serverSelectionTimeoutMS: isServerless ? 15000 : 10000, // Longer timeout for serverless
      socketTimeoutMS: isServerless ? 60000 : 45000, // Longer socket timeout for serverless
      connectTimeoutMS: isServerless ? 15000 : 10000, // Connection timeout
      maxPoolSize: isServerless ? 5 : 10, // Smaller pool for serverless
      minPoolSize: isServerless ? 0 : 2, // No minimum for serverless (connections are ephemeral)
      maxIdleTimeMS: isServerless ? 10000 : 30000, // Shorter idle time for serverless
      retryWrites: true, // Retry write operations on network errors
      w: 'majority', // Write concern: wait for majority of replicas
    };

    logger.info('Attempting to connect to MongoDB...');
    const conn = await mongoose.connect(process.env.MONGODB_URI, options);

    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    logger.info(`   Database: ${conn.connection.name}`);
    logger.info(`   Ready State: ${conn.connection.readyState} (1=connected)`);

    // Handle connection events (only register once)
    if (!mongoose.connection.listeners('error').length) {
      mongoose.connection.on('error', (err) => {
        logger.error('MongoDB connection error:', err);
      });
    }

    if (!mongoose.connection.listeners('disconnected').length) {
      mongoose.connection.on('disconnected', () => {
        logger.warn('⚠️  MongoDB disconnected. Mongoose will attempt to reconnect...');
      });
    }

    if (!mongoose.connection.listeners('reconnected').length) {
      mongoose.connection.on('reconnected', () => {
        logger.info('✅ MongoDB reconnected successfully');
      });
    }

    if (!mongoose.connection.listeners('connected').length) {
      mongoose.connection.on('connected', () => {
        logger.info('✅ MongoDB connected');
      });
    }

    return conn;
  } catch (error) {
    logger.error(`❌ MongoDB Connection Error: ${error.message}`);
    
    if (process.env.NODE_ENV === 'development') {
      logger.error('\n⚠️  MongoDB is not running or not accessible.');
      logger.error('Please ensure MongoDB is running on your system.');
      logger.error('For macOS: brew services start mongodb-community');
      logger.error('For Linux: sudo systemctl start mongod');
      logger.error('Or use MongoDB Atlas (cloud) and update MONGODB_URI in .env');
      logger.error(`\nConnection String Format: mongodb://localhost:27017/dbname`);
      logger.error(`Or MongoDB Atlas: mongodb+srv://user:pass@cluster.mongodb.net/dbname\n`);
    }
    
    throw error; // Re-throw to let caller handle
  }
};

/**
 * Get current database connection status
 */
export const getConnectionStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  
  return {
    readyState: mongoose.connection.readyState,
    state: states[mongoose.connection.readyState] || 'unknown',
    host: mongoose.connection.host,
    name: mongoose.connection.name,
    isConnected: mongoose.connection.readyState === 1,
  };
};

/**
 * Close database connection gracefully
 */
export const closeConnection = async () => {
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed gracefully');
    }
  } catch (error) {
    logger.error('Error closing MongoDB connection:', error);
    throw error;
  }
};

export default connectDB;

