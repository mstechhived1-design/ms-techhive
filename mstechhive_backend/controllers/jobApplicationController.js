import JobApplication from '../models/JobApplication.js';
import Applicant from '../models/Applicant.js';
import Job from '../models/Job.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Submit job application (public)
// @route   POST /api/job-applications
// @access  Public
export const submitApplication = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.body.job);
  
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'Job not found'
    });
  }
  
  if (job.status !== 'active') {
    return res.status(400).json({
      success: false,
      error: 'This job is not accepting applications'
    });
  }
  
  // Find or create applicant
  let applicant = await Applicant.findOne({ email: req.body.applicantEmail });
  
  if (applicant) {
    // Check if applicant can apply for this job
    const eligibility = applicant.canApplyForJob(req.body.job);
    
    if (!eligibility.canApply) {
      return res.status(400).json({
        success: false,
        error: eligibility.reason,
        data: {
          applicantId: applicant.applicantId,
          previousApplicationDate: eligibility.previousApplicationDate,
          canReapplyDate: eligibility.canReapplyDate,
          daysRemaining: eligibility.daysRemaining
        }
      });
    }
    
    // Update applicant information with latest data
    applicant.name = req.body.applicantName;
    applicant.phone = req.body.applicantPhone || applicant.phone;
    applicant.portfolio = req.body.portfolio || applicant.portfolio;
    applicant.linkedin = req.body.linkedin || applicant.linkedin;
    
    if (req.body.resume) {
      applicant.latestResume = {
        url: req.body.resume.url,
        filename: req.body.resume.filename,
        uploadedAt: new Date()
      };
    }
  } else {
    // Create new applicant
    applicant = new Applicant({
      email: req.body.applicantEmail,
      name: req.body.applicantName,
      phone: req.body.applicantPhone,
      portfolio: req.body.portfolio,
      linkedin: req.body.linkedin,
      latestResume: req.body.resume ? {
        url: req.body.resume.url,
        filename: req.body.resume.filename,
        uploadedAt: new Date()
      } : undefined
    });
    await applicant.save(); // Save to generate applicantId
  }
  
  // Create the job application
  const application = await JobApplication.create({
    ...req.body,
    applicant: applicant._id
  });
  
  // Add application to applicant's history
  applicant.addApplication(req.body.job, application._id, 'pending');
  await applicant.save();
  
  // Populate job details for socket event
  await application.populate('job', 'title department');
  await application.populate('applicant', 'applicantId name email');
  
  // Update job applications count
  job.applicationsCount += 1;
  await job.save();
  
  // Emit socket event for real-time notification
  if (req.io) {
    console.log('Emitting application:new event:', application._id);
    req.io.emit('application:new', application);
    // Also emit to admin room specifically
    req.io.to('admin').emit('application:new', application);
  }
  
  console.log('Application created successfully:', application._id);
  console.log('Applicant ID:', applicant.applicantId);
  
  res.status(201).json({
    success: true,
    data: application,
    applicantInfo: {
      applicantId: applicant.applicantId,
      totalApplications: applicant.applications.length,
      isNewApplicant: applicant.applications.length === 1
    }
  });
});

// @desc    Get all applications (admin only)
// @route   GET /api/job-applications
// @access  Private/Admin
export const getApplications = asyncHandler(async (req, res) => {
  const { job, status, page = 1, limit = 1000, search, dateFrom, dateTo } = req.query;
  
  const query = {};
  if (job) query.job = job;
  if (status && status !== 'all') query.status = status;
  
  // Search by applicant name or email
  if (search) {
    query.$or = [
      { applicantName: { $regex: search, $options: 'i' } },
      { applicantEmail: { $regex: search, $options: 'i' } }
    ];
  }
  
  // Date range filter
  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) {
      // Start of the day
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      query.createdAt.$gte = fromDate;
    }
    if (dateTo) {
      // End of the day
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      query.createdAt.$lte = toDate;
    }
  }
  
  const applications = await JobApplication.find(query)
    .populate('job', 'title department')
    .populate('reviewedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
  
  const total = await JobApplication.countDocuments(query);
  
  res.status(200).json({
    success: true,
    count: applications.length,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
    data: applications
  });
});

// @desc    Get single application (admin only)
// @route   GET /api/job-applications/:id
// @access  Private/Admin
export const getApplication = asyncHandler(async (req, res) => {
  const application = await JobApplication.findById(req.params.id)
    .populate('job', 'title department description requirements')
    .populate('reviewedBy', 'name email');
  
  if (!application) {
    return res.status(404).json({
      success: false,
      error: 'Application not found'
    });
  }
  
  res.status(200).json({
    success: true,
    data: application
  });
});

// @desc    Update application status (admin only)
// @route   PUT /api/job-applications/:id
// @access  Private/Admin
export const updateApplication = asyncHandler(async (req, res) => {
  let application = await JobApplication.findById(req.params.id);
  
  if (!application) {
    return res.status(404).json({
      success: false,
      error: 'Application not found'
    });
  }
  
  const oldStatus = application.status;
  
  // If status is being updated, set reviewedBy and reviewedAt
  if (req.body.status && req.body.status !== application.status) {
    req.body.reviewedBy = req.user.id;
    req.body.reviewedAt = new Date();
  }
  
  application = await JobApplication.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  ).populate('job', 'title department').populate('applicant', 'applicantId name email');
  
  // Update applicant's application history and status
  if (req.body.status && req.body.status !== oldStatus) {
    const applicant = await Applicant.findById(application.applicant);
    if (applicant) {
      applicant.updateApplicationStatus(application._id, req.body.status);
      
      // If hired, update applicant status
      if (req.body.status === 'hired') {
        applicant.status = 'hired';
      }
      
      await applicant.save();
    }
  }
  
  // Emit socket event
  if (req.io) {
    req.io.emit('application:updated', application);
  }
  
  res.status(200).json({
    success: true,
    data: application
  });
});

// @desc    Delete application (admin only)
// @route   DELETE /api/job-applications/:id
// @access  Private/Admin
export const deleteApplication = asyncHandler(async (req, res) => {
  const application = await JobApplication.findById(req.params.id);
  
  if (!application) {
    return res.status(404).json({
      success: false,
      error: 'Application not found'
    });
  }
  
  // Update job applications count
  const job = await Job.findById(application.job);
  if (job && job.applicationsCount > 0) {
    job.applicationsCount -= 1;
    await job.save();
  }
  
  await application.deleteOne();
  
  // Emit socket event
  if (req.io) {
    req.io.emit('application:deleted', { id: req.params.id });
  }
  
  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Clear all applications (admin only)
// @route   DELETE /api/job-applications
// @access  Private/Admin
export const clearAllApplications = asyncHandler(async (req, res) => {
  // Get all applications to update job counts
  const applications = await JobApplication.find({});
  
  // Update job application counts
  const jobIds = [...new Set(applications.map(app => app.job.toString()))];
  for (const jobId of jobIds) {
    const job = await Job.findById(jobId);
    if (job) {
      const count = applications.filter(app => app.job.toString() === jobId).length;
      job.applicationsCount = Math.max(0, job.applicationsCount - count);
      await job.save();
    }
  }
  
  // Delete all applications
  const result = await JobApplication.deleteMany({});
  
  // Emit socket event
  if (req.io) {
    req.io.emit('applications:cleared', { count: result.deletedCount });
  }
  
  res.status(200).json({
    success: true,
    message: `Deleted ${result.deletedCount} applications`,
    data: { deletedCount: result.deletedCount }
  });
});

// @desc    Check if applicant can apply for a job
// @route   POST /api/job-applications/check-eligibility
// @access  Public
export const checkEligibility = asyncHandler(async (req, res) => {
  const { email, jobId } = req.body;
  
  if (!email || !jobId) {
    return res.status(400).json({
      success: false,
      error: 'Email and job ID are required'
    });
  }
  
  // Check if job exists and is active
  const job = await Job.findById(jobId);
  if (!job) {
    return res.status(404).json({
      success: false,
      error: 'Job not found'
    });
  }
  
  if (job.status !== 'active') {
    return res.status(400).json({
      success: false,
      canApply: false,
      error: 'This job is not accepting applications'
    });
  }
  
  // Find applicant by email
  const applicant = await Applicant.findOne({ email: email.toLowerCase().trim() });
  
  if (!applicant) {
    // New applicant - can apply
    return res.status(200).json({
      success: true,
      canApply: true,
      isNewApplicant: true
    });
  }
  
  // Check eligibility
  const eligibility = applicant.canApplyForJob(jobId);
  
  if (!eligibility.canApply) {
    return res.status(200).json({
      success: true,
      canApply: false,
      applicantId: applicant.applicantId,
      reason: eligibility.reason,
      previousApplicationDate: eligibility.previousApplicationDate,
      canReapplyDate: eligibility.canReapplyDate,
      daysRemaining: eligibility.daysRemaining
    });
  }
  
  return res.status(200).json({
    success: true,
    canApply: true,
    applicantId: applicant.applicantId,
    isPreviousApplicant: eligibility.isPreviousApplicant || false,
    totalApplications: applicant.applications.length
  });
});
