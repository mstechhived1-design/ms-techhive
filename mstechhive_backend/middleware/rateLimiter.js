/**
 * Rate Limiting Middleware
 * Prevents abuse by limiting the number of requests from a single IP
 */

import rateLimit from 'express-rate-limit';
import { sendSecurityAlert } from '../utils/securityAlerts.js';

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'), // Limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many failed attempts. Please try again after some time.',
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => process.env.NODE_ENV === 'test',
  handler: (req, res, next, options) => {
    sendSecurityAlert({
      type: 'RATE_LIMIT_EXCEEDED',
      message: `IP ${req.ip} has exceeded the general API rate limit (${options.limit} requests per 15 minutes).`,
      ip: req.ip,
      path: req.originalUrl,
    });
    res.status(options.statusCode).json(options.message);
  }
});

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Limit each IP to 15 requests per windowMs
  message: {
    success: false,
    error: 'Too many failed attempts. Please try again after some time.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  skip: (req) => process.env.NODE_ENV === 'test',
  handler: (req, res, next, options) => {
    sendSecurityAlert({
      type: 'BRUTE_FORCE_SUSPECTED',
      message: `IP ${req.ip} has triggered the auth rate limit after multiple failed login attempts.`,
      ip: req.ip,
      path: req.originalUrl,
    });
    res.status(options.statusCode).json(options.message);
  }
});

// Upload rate limiter
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // Limit each IP to 20 uploads per hour
  message: {
    success: false,
    error: 'Too many uploads, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV === 'test',
  handler: (req, res, next, options) => {
    sendSecurityAlert({
      type: 'UPLOAD_LIMIT_EXCEEDED',
      message: `IP ${req.ip} has exceeded the hourly upload limit of ${options.limit} files.`,
      ip: req.ip,
      path: req.originalUrl,
    });
    res.status(options.statusCode).json(options.message);
  }
});

export { apiLimiter, authLimiter, uploadLimiter };