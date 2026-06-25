import express from 'express';
import { protect } from '../middleware/employeeAuth.js';
import { logOvertime, getMyOvertime, getAllOvertime, updateOvertimeStatus } from '../controllers/overtimeController.js';

const router = express.Router();

router.post('/', protect, logOvertime);
router.get('/me', protect, getMyOvertime);
router.get('/all', protect, getAllOvertime);
router.put('/:id', protect, updateOvertimeStatus);

export default router;
