import Applicant from '../models/Applicant.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Get all applicants (admin only)
// @route   GET /api/applicants
// @access  Private/Admin
export const getApplicants = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 50 } = req.query;
  
  const query = {};
  
  if (status && status !== 'all') {
    query.status = status;
  }
  
  // Search by name, email, or applicantId
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { applicantId: { $regex: search, $options: 'i' } }
    ];
  }
  
  const applicants = await Applicant.find(query)
    .populate('applications.job', 'title department')
    .populate('applications.jobApplication')
    .sort({ lastApplicationDate: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
  
  const total = await Applicant.countDocuments(query);
  
  res.status(200).json({
    success: true,
    count: applicants.length,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
    data: applicants
  });
});

// @desc    Get single applicant (admin only)
// @route   GET /api/applicants/:id
// @access  Private/Admin
export const getApplicant = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findById(req.params.id)
    .populate({
      path: 'applications.job',
      select: 'title department location employmentType'
    })
    .populate({
      path: 'applications.jobApplication',
      select: 'status coverLetter resume createdAt reviewedAt'
    });
  
  if (!applicant) {
    return res.status(404).json({
      success: false,
      error: 'Applicant not found'
    });
  }
  
  res.status(200).json({
    success: true,
    data: applicant
  });
});

// @desc    Get applicant by email (admin only)
// @route   GET /api/applicants/email/:email
// @access  Private/Admin
export const getApplicantByEmail = asyncHandler(async (req, res) => {
  const applicant = await Applicant.findOne({ email: req.params.email.toLowerCase() })
    .populate('applications.job', 'title department')
    .populate('applications.jobApplication');
  
  if (!applicant) {
    return res.status(404).json({
      success: false,
      error: 'Applicant not found'
    });
  }
  
  res.status(200).json({
    success: true,
    data: applicant
  });
});

// @desc    Update applicant status (admin only)
// @route   PUT /api/applicants/:id
// @access  Private/Admin
export const updateApplicant = asyncHandler(async (req, res) => {
  let applicant = await Applicant.findById(req.params.id);
  
  if (!applicant) {
    return res.status(404).json({
      success: false,
      error: 'Applicant not found'
    });
  }
  
  // Only allow updating certain fields
  const allowedUpdates = ['status', 'notes'];
  const updates = {};
  
  allowedUpdates.forEach(field => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });
  
  applicant = await Applicant.findByIdAndUpdate(
    req.params.id,
    updates,
    {
      new: true,
      runValidators: true
    }
  ).populate('applications.job', 'title department');
  
  res.status(200).json({
    success: true,
    data: applicant
  });
});

// @desc    Get applicant statistics (admin only)
// @route   GET /api/applicants/stats/overview
// @access  Private/Admin
export const getApplicantStats = asyncHandler(async (req, res) => {
  const totalApplicants = await Applicant.countDocuments();
  const activeApplicants = await Applicant.countDocuments({ status: 'active' });
  const hiredApplicants = await Applicant.countDocuments({ status: 'hired' });
  const blacklistedApplicants = await Applicant.countDocuments({ status: 'blacklisted' });
  
  // Get applicants with multiple applications
  const repeatedApplicants = await Applicant.countDocuments({
    $expr: { $gt: [{ $size: '$applications' }, 1] }
  });
  
  // Get recent applicants (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentApplicants = await Applicant.countDocuments({
    createdAt: { $gte: thirtyDaysAgo }
  });
  
  res.status(200).json({
    success: true,
    data: {
      totalApplicants,
      activeApplicants,
      hiredApplicants,
      blacklistedApplicants,
      repeatedApplicants,
      recentApplicants
    }
  });
});
