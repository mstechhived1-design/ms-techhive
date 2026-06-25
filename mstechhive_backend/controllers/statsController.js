import Job from '../models/Job.js';
import JobApplication from '../models/JobApplication.js';
import ContactSubmission from '../models/ContactSubmission.js';
import Employee from '../models/Employee.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get all dashboard statistics in one call
// @route   GET /api/stats/dashboard
// @access  Private/Admin/HR
export const getDashboardStats = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Execute all counts in parallel for maximum speed
  const [
    jobCounts,
    applicationCounts,
    contactCounts,
    employeeCounts
  ] = await Promise.all([
    // Jobs
    Promise.all([
      Job.countDocuments(),
      Job.countDocuments({ status: 'active' })
    ]),
    // Applications
    Promise.all([
      JobApplication.countDocuments(),
      JobApplication.countDocuments({ status: 'pending' })
    ]),
    // Contact Submissions
    Promise.all([
      ContactSubmission.countDocuments(),
      ContactSubmission.countDocuments({ status: 'new' }),
      ContactSubmission.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
    ]),
    // Employees
    Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ status: 'active' })
    ])
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs: {
        total: jobCounts[0],
        active: jobCounts[1]
      },
      applications: {
        total: applicationCounts[0],
        pending: applicationCounts[1]
      },
      contacts: {
        total: contactCounts[0],
        new: contactCounts[1],
        recent: contactCounts[2]
      },
      employees: {
        total: employeeCounts[0],
        active: employeeCounts[1]
      },
      timestamp: new Date().toISOString()
    }
  });
});
