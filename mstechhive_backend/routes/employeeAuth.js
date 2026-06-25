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

const router = express.Router();

// Public routes
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);

// Protected routes
router.use(protect);
router.get('/me', getMe);
router.get('/colleagues', getColleagues);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);

export default router;


