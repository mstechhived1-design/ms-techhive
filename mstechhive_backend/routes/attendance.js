import express from 'express';
import {
  checkIn,
  checkOut,
  getHistory
} from '../controllers/attendanceController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

// All attendance routes require employee auth
router.use(protect);

router.post('/check-in', upload.single('photo'), checkIn);
router.post('/check-out', checkOut);
router.get('/history', getHistory);

export default router;
