import express from 'express';
import {
  getShifts,
  createShift,
  updateShift,
  deleteShift,
  assignShiftToEmployee
} from '../controllers/shiftController.js';

const router = express.Router();

import { protect, authorize } from '../middleware/auth.js';

// Protect all routes and limit to admin/hr
router.use(protect);
router.use(authorize('admin', 'hr'));

router
  .route('/')
  .get(getShifts)
  .post(createShift);

router
  .route('/:id')
  .put(updateShift)
  .delete(deleteShift);

router.post('/assign', assignShiftToEmployee);

export default router;
