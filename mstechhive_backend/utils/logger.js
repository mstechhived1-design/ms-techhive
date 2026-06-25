/**
 * Production-ready logger utility
 * Provides structured logging with different log levels
 */

const isDevelopment = process.env.NODE_ENV === 'development';

const logLevels = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
};

const currentLogLevel = isDevelopment ? logLevels.DEBUG : logLevels.INFO;

const formatMessage = (level, message, ...args) => {
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] [${level}]`;
  
  if (args.length > 0) {
    return { prefix, message, data: args };
  }
  return { prefix, message };
};

const logger = {
  error: (message, ...args) => {
    if (currentLogLevel >= logLevels.ERROR) {
      const formatted = formatMessage('ERROR', message, ...args);
      console.error(formatted.prefix, formatted.message, ...(formatted.data || []));
      
      // In production, you might want to send to error tracking service
      // Example: Sentry.captureException(new Error(message), { extra: args });
    }
  },

  warn: (message, ...args) => {
    if (currentLogLevel >= logLevels.WARN) {
      const formatted = formatMessage('WARN', message, ...args);
      console.warn(formatted.prefix, formatted.message, ...(formatted.data || []));
    }
  },

  info: (message, ...args) => {
    if (currentLogLevel >= logLevels.INFO) {
      const formatted = formatMessage('INFO', message, ...args);
      console.log(formatted.prefix, formatted.message, ...(formatted.data || []));
    }
  },

  debug: (message, ...args) => {
    if (currentLogLevel >= logLevels.DEBUG && isDevelopment) {
      const formatted = formatMessage('DEBUG', message, ...args);
      console.debug(formatted.prefix, formatted.message, ...(formatted.data || []));
    }
  },
};

export default logger;
