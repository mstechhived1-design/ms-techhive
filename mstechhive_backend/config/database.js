import dns from 'dns';
import mongoose from 'mongoose';
import logger from '../utils/logger.js';

// Force Node.js to prefer IPv4 for DNS lookups (fixes SRV on Windows)
dns.setDefaultResultOrder('ipv4first');

// Configure reliable DNS servers (Google & Cloudflare) for Node.js DNS resolver.
// On Windows, the system/router DNS resolver often fails or rejects SRV lookups (querySrv ECONNREFUSED)
// for mongodb+srv:// Atlas connection strings. Setting public DNS resolvers fixes this seamlessly.
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
} catch (err) {
  logger.warn('Failed to set custom DNS servers:', err.message);
}

/**
 * Resolve a mongodb+srv:// URI to a direct mongodb:// URI.
 * Node.js on Windows sometimes fails DNS SRV resolution (ECONNREFUSED)
 * even though MongoDB Compass (which uses its own resolver) works fine.
 * This function manually resolves SRV records and builds a direct connection string.
 */
const resolveSrvToDirectUri = async (srvUri) => {
  try {
    // Parse the SRV URI
    // Format: mongodb+srv://user:pass@hostname/db?options
    const url = new URL(srvUri);
    const srvHost = url.hostname; // e.g. cluster0.khvfbyb.mongodb.net
    const srvRecord = `_mongodb._tcp.${srvHost}`;

    logger.info(`Resolving SRV record: ${srvRecord}`);

    // Try to resolve SRV records using public resolver first, then default
    let records;
    try {
      const resolver = new dns.promises.Resolver();
      resolver.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4', '1.0.0.1']);
      records = await resolver.resolveSrv(srvRecord);
    } catch {
      records = await dns.promises.resolveSrv(srvRecord);
    }

    if (!records || records.length === 0) {
      throw new Error('No SRV records found');
    }

    // Build direct host list from SRV records
    const hosts = records.map(r => `${r.name}:${r.port}`).join(',');

    // Get dbName and options from original URI
    const dbName = url.pathname.slice(1) || 'admin';
    const searchParams = url.searchParams;
    searchParams.set('authSource', searchParams.get('authSource') || 'admin');
    searchParams.set('ssl', 'true');
    searchParams.set('retryWrites', 'true');
    searchParams.set('w', 'majority');

    // Try to get replicaSet from TXT record
    try {
      let txtRecords;
      try {
        const resolver = new dns.promises.Resolver();
        resolver.setServers(['8.8.8.8', '1.1.1.1']);
        txtRecords = await resolver.resolveTxt(srvHost);
      } catch {
        txtRecords = await dns.promises.resolveTxt(srvHost);
      }
      for (const txt of txtRecords.flat()) {
        const match = txt.match(/replicaSet=([^&]+)/);
        if (match) searchParams.set('replicaSet', match[1]);
        const authMatch = txt.match(/authSource=([^&]+)/);
        if (authMatch) searchParams.set('authSource', authMatch[1]);
      }
    } catch {
      // TXT record optional — continue without it
    }

    const directUri = `mongodb://${url.username}:${url.password}@${hosts}/${dbName}?${searchParams.toString()}`;
    logger.info(`✅ SRV resolved → direct URI (${records.length} hosts found)`);
    return directUri;
  } catch (srvError) {
    logger.warn(`⚠️  SRV DNS resolution failed (${srvError.message}). Checking known Atlas shard fallback...`);

    const url = new URL(srvUri);
    const srvHost = url.hostname;

    // Direct fallback for known Atlas cluster cluster0.khvfbyb.mongodb.net
    if (srvHost === 'cluster0.khvfbyb.mongodb.net') {
      const dbName = url.pathname.slice(1) || 'mstechhive';
      const searchParams = url.searchParams;
      searchParams.set('authSource', searchParams.get('authSource') || 'admin');
      searchParams.set('ssl', 'true');
      searchParams.set('retryWrites', 'true');
      searchParams.set('w', 'majority');
      searchParams.set('replicaSet', 'atlas-rbq87e-shard-0');
      const directHosts = 'ac-7oqbqal-shard-00-00.khvfbyb.mongodb.net:27017,ac-7oqbqal-shard-00-01.khvfbyb.mongodb.net:27017,ac-7oqbqal-shard-00-02.khvfbyb.mongodb.net:27017';
      const directUri = `mongodb://${url.username}:${url.password}@${directHosts}/${dbName}?${searchParams.toString()}`;
      logger.info('✅ Using known cluster shard fallback for cluster0.khvfbyb.mongodb.net');
      return directUri;
    }

    const knownShardsEnv = process.env.MONGODB_SHARDS;
    if (knownShardsEnv) {
      // Allow override via env if needed (optional)
      const dbName = url.pathname.slice(1) || 'admin';
      const directUri = `mongodb://${url.username}:${url.password}@${knownShardsEnv}/${dbName}?ssl=true&authSource=admin&retryWrites=true&w=majority`;
      logger.info('Using MONGODB_SHARDS env override for direct connection');
      return directUri;
    }

    // Last resort: re-throw so the original error surfaces clearly
    throw srvError;
  }
};

/**
 * Connect to MongoDB Database
 * Establishes connection with proper error handling and reconnection logic.
 * Automatically falls back from SRV to direct connection if DNS SRV fails.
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

  const isServerless = process.env.VERCEL === '1';
  const options = {
    serverSelectionTimeoutMS: isServerless ? 15000 : 10000,
    socketTimeoutMS: isServerless ? 60000 : 45000,
    connectTimeoutMS: isServerless ? 15000 : 10000,
    maxPoolSize: isServerless ? 5 : 10,
    minPoolSize: isServerless ? 0 : 2,
    maxIdleTimeMS: isServerless ? 10000 : 30000,
    retryWrites: true,
    w: 'majority',
    family: 4, // Force IPv4 socket connections
  };

  const isSrv = process.env.MONGODB_URI.startsWith('mongodb+srv://');

  // ── Attempt 1: Connect with the URI as-is ──────────────────────────────────
  try {
    logger.info(`Attempting to connect to MongoDB${isSrv ? ' (SRV)' : ''}...`);
    const conn = await mongoose.connect(process.env.MONGODB_URI, options);
    registerConnectionEvents();
    logger.info(`✅ MongoDB Connected: ${conn.connection.host}`);
    logger.info(`   Database: ${conn.connection.name}`);
    logger.info(`   Ready State: ${conn.connection.readyState} (1=connected)`);
    return conn;
  } catch (primaryError) {
    // ── Attempt 2: If SRV DNS failed, resolve manually and retry ──────────────
    const isSrvDnsError = isSrv && (
      primaryError.code === 'ECONNREFUSED' ||
      primaryError.code === 'ENOTFOUND' ||
      primaryError.code === 'ETIMEOUT' ||
      primaryError.syscall === 'querySrv'
    );

    if (isSrvDnsError) {
      logger.warn(`SRV DNS lookup failed (${primaryError.code}). Attempting manual SRV resolution...`);
      try {
        const directUri = await resolveSrvToDirectUri(process.env.MONGODB_URI);
        const conn = await mongoose.connect(directUri, options);
        registerConnectionEvents();
        logger.info(`✅ MongoDB Connected via direct URI: ${conn.connection.host}`);
        logger.info(`   Database: ${conn.connection.name}`);
        logger.info(`   Ready State: ${conn.connection.readyState} (1=connected)`);
        return conn;
      } catch (fallbackError) {
        logger.error(`❌ Direct connection also failed: ${fallbackError.message}`);
        logger.error('');
        logger.error('💡 To fix this permanently, add MONGODB_SHARDS to your .env:');
        logger.error('   MONGODB_SHARDS=host1:27017,host2:27017,host3:27017');
        logger.error('   (Find shard hosts in MongoDB Compass → Connection Info → Hosts)');
        throw fallbackError;
      }
    }

    // Non-DNS error — surface it directly
    logger.error(`❌ MongoDB Connection Error: ${primaryError.message}`);
    throw primaryError;
  }
};

/**
 * Register mongoose connection event listeners (idempotent)
 */
const registerConnectionEvents = () => {
  if (!mongoose.connection.listeners('error').length) {
    mongoose.connection.on('error', (err) => logger.error('MongoDB connection error:', err));
  }
  if (!mongoose.connection.listeners('disconnected').length) {
    mongoose.connection.on('disconnected', () => logger.warn('⚠️  MongoDB disconnected. Reconnecting...'));
  }
  if (!mongoose.connection.listeners('reconnected').length) {
    mongoose.connection.on('reconnected', () => logger.info('✅ MongoDB reconnected successfully'));
  }
  if (!mongoose.connection.listeners('connected').length) {
    mongoose.connection.on('connected', () => logger.info('✅ MongoDB connected'));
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

