import express from 'express';
import {
  getEmployees,
  getEmployee,
  getPublicEmployeeList,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  adminResetPassword,
  getPasswordResetOTPs,
  getEmployeeStats,
  getEmployeeById,
  toggleWFH,
  submitEnquiry,
} from '../controllers/employeeController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes - no auth required
router.get('/public', getPublicEmployeeList);   // SEO sitemap: list of all empIds + names
router.get('/profile/:empId', getEmployee);     // Public profile by empId
router.post('/profile/:empId/enquire', submitEnquiry); // Submit enquiry and send email

// Protected routes
router.use(protect);

// Allow any authenticated user to fetch the employee list
router.get('/', getEmployees);

// Admin & HR only from here
router.use(authorize('admin', 'hr'));

// OTPs can be viewed by Admin and HR
router.get('/password-reset-otps', getPasswordResetOTPs);
router.get('/stats/overview', getEmployeeStats);

router.post('/', createEmployee);

router.route('/:id')
  .get(getEmployeeById)
  .put(updateEmployee);

// Password Reset can be done by Admin and HR
router.post('/:id/reset-password', adminResetPassword);

// Toggle WFH status
router.put('/:id/wfh', toggleWFH);

// DELETION: Only allowed for Admin
router.delete('/:id', authorize('admin'), deleteEmployee);

export default router;
