import express from 'express';
import { getDashboardStats } from '../controllers/statsController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// All stats are protected
router.get('/dashboard', protect, authorize('admin', 'hr'), getDashboardStats);

export default router;
