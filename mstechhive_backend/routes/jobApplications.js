import express from 'express';
import {
  submitApplication,
  getApplications,
  getApplication,
  updateApplication,
  deleteApplication,
  clearAllApplications,
  checkEligibility
} from '../controllers/jobApplicationController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.post('/', submitApplication);
router.post('/check-eligibility', checkEligibility); // Check before applying

// Admin routes
router.get('/', protect, admin, getApplications);
router.get('/:id', protect, admin, getApplication);
router.put('/:id', protect, admin, updateApplication);
router.delete('/clear-all', protect, admin, clearAllApplications); // Must be before /:id route
router.delete('/:id', protect, admin, deleteApplication);

export default router;

