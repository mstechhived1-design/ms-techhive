import express from 'express';
import { generatePayroll, getPayrolls } from '../controllers/payrollController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';

const router = express.Router();

router.use(protect);

router.post('/generate', authorizeEmployeeRole('admin'), generatePayroll);
router.get('/', getPayrolls);

export default router;
