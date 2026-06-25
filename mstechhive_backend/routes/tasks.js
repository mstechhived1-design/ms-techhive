import express from 'express';
import { createTask, getTasks, updateTaskStatus, deleteTask } from '../controllers/taskController.js';
import { protect, authorizeEmployeeRole } from '../middleware/employeeAuth.js';

const router = express.Router();

router.use(protect);

router.route('/')
  .get(getTasks)
  .post(authorizeEmployeeRole('admin', 'hr'), createTask);

router.route('/:id')
  .put(updateTaskStatus)
  .delete(authorizeEmployeeRole('admin', 'hr'), deleteTask);

export default router;
