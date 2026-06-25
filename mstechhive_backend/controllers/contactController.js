import ContactSubmission from '../models/ContactSubmission.js';
import asyncHandler from '../middleware/asyncHandler.js';

// @desc    Submit contact form (public)
// @route   POST /api/contact
// @access  Public
export const submitContact = asyncHandler(async (req, res) => {
  const submission = await ContactSubmission.create(req.body);
  
  // Emit socket event for real-time notification
  if (req.io) {
    req.io.emit('contact:new', submission);
  }
  
  res.status(201).json({
    success: true,
    message: 'Thank you for contacting us! We will get back to you soon.',
    data: submission
  });
});

// @desc    Get all contact submissions (admin only)
// @route   GET /api/contact
// @access  Private/Admin
export const getSubmissions = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  
  const query = {};
  if (status) query.status = status;
  
  const submissions = await ContactSubmission.find(query)
    .populate('repliedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
  
  const total = await ContactSubmission.countDocuments(query);
  
  res.status(200).json({
    success: true,
    count: submissions.length,
    total,
    pages: Math.ceil(total / limit),
    currentPage: page,
    data: submissions
  });
});

// @desc    Get single submission (admin only)
// @route   GET /api/contact/:id
// @access  Private/Admin
export const getSubmission = asyncHandler(async (req, res) => {
  const submission = await ContactSubmission.findById(req.params.id)
    .populate('repliedBy', 'name email');
  
  if (!submission) {
    return res.status(404).json({
      success: false,
      error: 'Submission not found'
    });
  }
  
  // Mark as read if it's new
  if (submission.status === 'new') {
    submission.status = 'read';
    await submission.save();
  }
  
  res.status(200).json({
    success: true,
    data: submission
  });
});

// @desc    Update submission (admin only)
// @route   PUT /api/contact/:id
// @access  Private/Admin
export const updateSubmission = asyncHandler(async (req, res) => {
  let submission = await ContactSubmission.findById(req.params.id);
  
  if (!submission) {
    return res.status(404).json({
      success: false,
      error: 'Submission not found'
    });
  }
  
  // If status is being updated to replied, set repliedBy and repliedAt
  if (req.body.status === 'replied' && submission.status !== 'replied') {
    req.body.repliedBy = req.user.id;
    req.body.repliedAt = new Date();
  }
  
  submission = await ContactSubmission.findByIdAndUpdate(
    req.params.id,
    req.body,
    {
      new: true,
      runValidators: true
    }
  ).populate('repliedBy', 'name email');
  
  // Emit socket event
  if (req.io) {
    req.io.emit('contact:updated', submission);
  }
  
  res.status(200).json({
    success: true,
    data: submission
  });
});

// @desc    Delete submission (admin only)
// @route   DELETE /api/contact/:id
// @access  Private/Admin
export const deleteSubmission = asyncHandler(async (req, res) => {
  const submission = await ContactSubmission.findById(req.params.id);
  
  if (!submission) {
    return res.status(404).json({
      success: false,
      error: 'Submission not found'
    });
  }
  
  await submission.deleteOne();
  
  // Emit socket event
  if (req.io) {
    req.io.emit('contact:deleted', { id: req.params.id });
  }
  
  res.status(200).json({
    success: true,
    data: {}
  });
});

// @desc    Get contact statistics (admin only)
// @route   GET /api/contact/stats/overview
// @access  Private/Admin
export const getContactStats = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    total,
    newCount,
    readCount,
    repliedCount,
    recentSubmissions
  ] = await Promise.all([
    ContactSubmission.countDocuments(),
    ContactSubmission.countDocuments({ status: 'new' }),
    ContactSubmission.countDocuments({ status: 'read' }),
    ContactSubmission.countDocuments({ status: 'replied' }),
    ContactSubmission.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
  ]);
  
  res.status(200).json({
    success: true,
    data: {
      total,
      new: newCount,
      read: readCount,
      replied: repliedCount,
      recentSubmissions
    }
  });
});

