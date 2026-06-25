import express from 'express';
import { protect } from '../middleware/employeeAuth.js';
import {
  submitMorningPlan,
  submitEveningReport,
  getMyWorkStatus,
  getAllWorkStatus,
  addAdminFeedback
} from '../controllers/workStatusController.js';

const router = express.Router();

router.post('/morning', protect, submitMorningPlan);
router.post('/evening', protect, submitEveningReport);
router.get('/me', protect, getMyWorkStatus);
router.get('/all', protect, getAllWorkStatus);
router.put('/:id/feedback', protect, addAdminFeedback);

export default router;
