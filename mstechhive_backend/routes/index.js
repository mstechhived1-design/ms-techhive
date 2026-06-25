import express from 'express';
import authRoutes from './auth.js';
import employeeRoutes from './employees.js';
import employeeAuthRoutes from './employeeAuth.js';
import uploadRoutes from './upload.js';
import jobRoutes from './jobs.js';
import jobApplicationRoutes from './jobApplications.js';
import applicantRoutes from './applicants.js';
import contactRoutes from './contact.js';
import translationRoutes from './translation.js';
import projectRoutes from './projects.js';
import productRoutes from './products.js';
import statsRoutes from './stats.js';
import departmentRoutes from './departments.js';
import attendanceRoutes from './attendance.js';
import leaveRoutes from './leaves.js';
import holidayRoutes from './holidays.js';
import payrollRoutes from './payroll.js';
import taskRoutes from './tasks.js';
import messageRoutes from './messages.js';
import settingsRoutes from './settings.js';
import workStatusRoutes from './workStatus.js';
import salaryRoutes from './salary.js';
import advanceRoutes from './advance.js';
import overtimeRoutes from './overtime.js';
import shiftRoutes from './shifts.js';

const router = express.Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/jobs', jobRoutes);
router.use('/job-applications', jobApplicationRoutes);
router.use('/applicants', applicantRoutes);
router.use('/contact', contactRoutes);
router.use('/employees', employeeRoutes);
router.use('/employee-auth', employeeAuthRoutes);
router.use('/upload', uploadRoutes);
router.use('/translate', translationRoutes);
router.use('/projects', projectRoutes);
router.use('/products', productRoutes);
router.use('/stats', statsRoutes);
router.use('/departments', departmentRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/leaves', leaveRoutes);
router.use('/holidays', holidayRoutes);
router.use('/payroll', payrollRoutes);
router.use('/tasks', taskRoutes);
router.use('/messages', messageRoutes);
router.use('/settings', settingsRoutes);
router.use('/work-status', workStatusRoutes);
router.use('/salary', salaryRoutes);
router.use('/advance', advanceRoutes);
router.use('/overtime', overtimeRoutes);
router.use('/shifts', shiftRoutes);

// Health check route
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

export default router;

