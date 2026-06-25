import express from 'express';
import { protect } from '../middleware/employeeAuth.js';
import { getMySalary, updateEmployeeSalary, getAllEmployeesSalary } from '../controllers/salaryController.js';

const router = express.Router();

router.get('/me', protect, getMySalary);
router.get('/all', protect, getAllEmployeesSalary);
router.put('/:employeeId', protect, updateEmployeeSalary);

export default router;
