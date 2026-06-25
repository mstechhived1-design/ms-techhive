import express from 'express';
import { protect } from '../middleware/employeeAuth.js';
import { requestAdvance, getMyAdvances, getAllAdvances, updateAdvanceStatus } from '../controllers/advanceController.js';

const router = express.Router();

router.post('/', protect, requestAdvance);
router.get('/me', protect, getMyAdvances);
router.get('/all', protect, getAllAdvances);
router.put('/:id', protect, updateAdvanceStatus);

export default router;
