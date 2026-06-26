import express from 'express';
import { getCompanyDetails, updateCompanyDetails, geocodeAddress } from '../controllers/settingsController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';

const router = express.Router();

router.route('/company-details')
  .get(protect, getCompanyDetails)
  .post(protect, authorizeEmployeeRole('admin'), updateCompanyDetails);

router.post('/geocode', protect, authorizeEmployeeRole('admin'), geocodeAddress);

export default router;
