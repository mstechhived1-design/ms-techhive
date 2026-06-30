import express from 'express';
import {
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  verifyOTP,
  resetPassword,
  getColleagues,
} from '../controllers/employeeAuthController.js';
import { protect } from '../middleware/employeeAuth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public routes
router.post('/login', authLimiter, login);
router.post('/forgot-password', authLimiter, forgotPassword);
router.post('/verify-otp', authLimiter, verifyOTP);
router.post('/reset-password', authLimiter, resetPassword);

// Protected routes
router.use(protect);
router.get('/me', getMe);
router.get('/colleagues', getColleagues);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);

export default router;


