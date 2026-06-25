import express from 'express';
import { getCompanyDetails, updateCompanyDetails, geocodeAddress } from '../controllers/settingsController.js';
import { protect, admin } from '../middleware/auth.js';

const router = express.Router();

router.route('/company-details')
  .get(protect, admin, getCompanyDetails)
  .post(protect, admin, updateCompanyDetails);

router.post('/geocode', protect, admin, geocodeAddress);

export default router;
