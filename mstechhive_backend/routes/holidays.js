import express from 'express';
import { getHolidays, addHoliday, deleteHoliday } from '../controllers/holidayController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getHolidays)
  .post(authorizeEmployeeRole('admin'), addHoliday);

router.delete('/:id', authorizeEmployeeRole('admin'), deleteHoliday);

export default router;
