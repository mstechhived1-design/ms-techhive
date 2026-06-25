import express from 'express';
import { 
  applyLeave, 
  getLeaves, 
  updateLeaveStatus, 
  cancelLeave, 
  bulkApproveLeaves, 
  bulkRejectLeaves 
} from '../controllers/leaveController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .post(applyLeave)
  .get(getLeaves);

router.put('/:id/status', authorizeEmployeeRole('admin'), updateLeaveStatus);
router.put('/:id/cancel', cancelLeave);

router.post('/bulk-approve', authorizeEmployeeRole('admin'), bulkApproveLeaves);
router.post('/bulk-reject', authorizeEmployeeRole('admin'), bulkRejectLeaves);

export default router;
