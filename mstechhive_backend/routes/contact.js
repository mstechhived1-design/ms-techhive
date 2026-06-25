import express from 'express';
import {
  submitContact,
  getSubmissions,
  getSubmission,
  updateSubmission,
  deleteSubmission,
  getContactStats
} from '../controllers/contactController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public route
router.post('/', submitContact);

// Admin & HR routes
router.get('/stats/overview', protect, authorize('admin', 'hr'), getContactStats);
router.get('/', protect, authorize('admin', 'hr'), getSubmissions);
router.get('/:id', protect, authorize('admin', 'hr'), getSubmission);
router.put('/:id', protect, authorize('admin', 'hr'), updateSubmission);

// Only Admin can delete
router.delete('/:id', protect, authorize('admin'), deleteSubmission);

export default router;

