import Job from '../models/Job.js';
import JobApplication from '../models/JobApplication.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get all jobs (public)
// @route   GET /api/jobs
// @access  Public
export const getJobs = asyncHandler(async (req, res) => {
  const { status, department, type } = req.query;
  
  const query = {};
  if (status) query.status = status;
  if (department) query.department = department;
  if (type) query.type = type;
  
  const jobs = await Job.find(query)
    .populate('postedBy', 'name email')
    .sort({ createdAt: -1 });
  
  res.status(200).json({
    success: true,
    count: jobs.length,
    data: jobs
  });
});

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Public
export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id)
    .populate('postedBy', 'name email');
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'Job not found'
    });
  }
  
  // Increment views
  job.views += 1;
  await job.save();
  
  res.status(200).json({
    success: true,
    data: job
  });
});

// @desc    Create job (admin only)
// @route   POST /api/jobs
// @access  Private/Admin
export const createJob = asyncHandler(async (req, res) => {
  req.body.postedBy = req.user.id;
  
  const job = await Job.create(req.body);
  
  // Emit socket event for real-time update
  if (req.io) {
    req.io.emit('job:created', job);
  }
  
  res.status(201).json({
    success: true,
    data: job
  });
});

// @desc    Update job (admin only)
// @route   PUT /api/jobs/:id
// @access  Private/Admin
export const updateJob = asyncHandler(async (req, res) => {
  let job = await Job.findById(req.params.id);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'Job not found'
    });
  }
  
  job = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true
  });
  
  // Emit socket event
  if (req.io) {
    req.io.emit('job:updated', job);
  }
  
  res.status(200).json({
    success: true,
    data: job
  });
});

// @desc    Delete job (admin only)
// @route   DELETE /api/jobs/:id
// @access  Private/Admin
export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'Job not found'
    });
  }
  
  // Delete all applications for this job
  await JobApplication.deleteMany({ job: job._id });
  
  await job.deleteOne();
  
  // Emit socket event
  if (req.io) {
    req.io.emit('job:deleted', { id: req.params.id });
  }
  
  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Get job statistics (admin only)
// @route   GET /api/jobs/stats/overview
// @access  Private/Admin
export const getJobStats = asyncHandler(async (req, res) => {
  const [
    totalJobs,
    activeJobs,
    totalApplications,
    pendingApplications,
    jobsByDepartment
  ] = await Promise.all([
    Job.countDocuments(),
    Job.countDocuments({ status: 'active' }),
    JobApplication.countDocuments(),
    JobApplication.countDocuments({ status: 'pending' }),
    Job.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }])
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      totalJobs,
      activeJobs,
      totalApplications,
      pendingApplications,
      jobsByDepartment
    }
  });
});

