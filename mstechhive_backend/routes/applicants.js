import express from 'express';
import {
  getApplicants,
  getApplicant,
  getApplicantByEmail,
  updateApplicant,
  getApplicantStats
} from '../controllers/applicantController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected and admin-only
router.get('/stats/overview', protect, admin, getApplicantStats);
router.get('/email/:email', protect, admin, getApplicantByEmail);
router.get('/:id', protect, admin, getApplicant);
router.get('/', protect, admin, getApplicants);
router.put('/:id', protect, admin, updateApplicant);

export default router;
