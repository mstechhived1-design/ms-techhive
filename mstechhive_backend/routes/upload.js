import express from 'express';
import multer from 'multer';
import { uploadImage, uploadDocument, viewFile } from '../controllers/uploadController.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, uploadDocument as uploadDoc } from '../config/cloudinary.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import logger from '../utils/logger.js';

const router = express.Router();

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

// Unified auth middleware to allow both Admins and Employees
const unifiedAuth = async (req, res, next) => {
  try {
    let token;
    
    // Get token from header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, error: 'Not authorized: No token provided' });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if it's an employee token
    if (decoded.type === 'employee') {
       const employee = await Employee.findById(decoded.id);
       if (!employee) {
         return res.status(401).json({ success: false, error: 'Employee not found' });
       }
       req.employee = employee;
       return next();
    }
    
    // Otherwise assume it's a user (admin/staff) token
    const user = await User.findById(decoded.id);
    if (!user) {
        return res.status(401).json({ success: false, error: 'User not found' });
    }
    
    // Only allow admins if it's a user token
    if (user.role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Not authorized: Admin access required' });
    }
    
    req.user = user;
    next();

  } catch (err) {
    logger.error('Auth error in upload:', err);
    return res.status(401).json({ success: false, error: 'Not authorized: Invalid token' });
  }
};

// Upload image route - Admin and Employees
router.post('/', unifiedAuth, uploadLimiter, upload.single('image'), (err, req, res, next) => {
  if (err) {
    logger.error('Image upload error:', err);
    return res.status(400).json({
      success: false,
      error: err.message || 'File upload error',
    });
  }
  next();
}, uploadImage);

// Upload document route - Public (for job applications)
router.post('/document', uploadLimiter, (req, res, next) => {
  logger.debug('Document upload request received', {
    contentType: req.headers['content-type'],
    contentLength: req.headers['content-length'],
    method: req.method,
  });
  
  // Use multer middleware
  uploadDoc.single('file')(req, res, (err) => {
    if (err) {
      logger.error('Multer error:', {
        type: err.constructor.name,
        isMulterError: err instanceof multer.MulterError,
        message: err.message,
        code: err.code,
        field: err.field,
      });
      
      let errorMessage = 'File upload error';
      
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          errorMessage = 'File size too large. Maximum size is 10MB';
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
          errorMessage = 'Unexpected file field. Please use the field name "file".';
        } else {
          errorMessage = err.message || `Upload error: ${err.code}`;
        }
      } else if (err.message) {
        errorMessage = err.message;
      }
      
      return res.status(400).json({
        success: false,
        error: errorMessage,
      });
    }
    
    logger.debug('File processed by multer', {
      fileExists: !!req.file,
      body: req.body,
    });
    
    if (!req.file) {
      logger.warn('No file in request after multer processing');
      return res.status(400).json({
        success: false,
        error: 'No file uploaded. Please select a file and ensure the field name is "file".',
      });
    }
    
    logger.debug('File uploaded successfully', {
      fieldname: req.file.fieldname,
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
    });
    
    next();
  });
}, uploadDocument);

// View file route
router.get('/view-file', unifiedAuth, viewFile);

export default router;
