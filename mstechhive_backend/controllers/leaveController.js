import asyncHandler from '../middleware/asyncHandler.js';
import Leave from '../models/Leave.js';
import Employee from '../models/Employee.js';
import moment from 'moment';

// @desc    Apply for leave
// @route   POST /api/leaves
// @access  Private (Employee)
export const applyLeave = asyncHandler(async (req, res, next) => {
  const { startDate, endDate, type, reason, latitude, longitude, emergencyContact, workHandoverEmployee, leaveDuration, session, requestedLocation: clientLocation } = req.body;

  if (!startDate || !endDate || !type || !reason) {
    return res.status(400).json({ success: false, error: 'Please provide all required fields' });
  }

  const reqStartDate = new Date(startDate);
  const reqEndDate = new Date(endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  reqStartDate.setHours(0, 0, 0, 0);
  reqEndDate.setHours(0, 0, 0, 0);

  if (reqStartDate < today) {
    return res.status(400).json({ success: false, error: 'Start date cannot be in the past' });
  }

  if (reqEndDate < reqStartDate) {
    return res.status(400).json({ success: false, error: 'End date must be greater than or equal to start date' });
  }

  if (emergencyContact) {
    const cleaned = emergencyContact.replace(/[-()\s+]/g, '');
    if (cleaned.length < 7 || cleaned.length > 15 || !/^\d+$/.test(cleaned)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid emergency contact phone number (7-15 digits)' });
    }
  }

  // Find Employee Details
  const employee = await Employee.findById(req.employee._id);
  if (!employee) {
    return res.status(404).json({ success: false, error: 'Employee not found' });
  }

  // Prevent overlapping leaves
  const overlappingLeave = await Leave.findOne({
    employeeId: req.employee._id,
    status: { $in: ['Pending', 'Approved'] },
    startDate: { $lte: reqEndDate },
    endDate: { $gte: reqStartDate }
  });

  if (overlappingLeave) {
    return res.status(400).json({ success: false, error: 'You have an overlapping leave request during these dates' });
  }

  // Calculate days count
  const startMoment = moment(startDate);
  const endMoment = moment(endDate);
  let totalDays = endMoment.diff(startMoment, 'days') + 1;
  if (leaveDuration === 'Half Day') {
    totalDays = 0.5;
  }

  // Reverse Geocoding via OSM Nominatim API
  let city = '';
  let district = '';
  let state = '';
  let country = '';
  let pincode = '';
  let requestedLocation = clientLocation || 'Unknown Location';

  if (latitude && longitude && !clientLocation) {
    try {
      const geoRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
        { headers: { 'User-Agent': 'MSTechHive-HRMS/1.0' } }
      );
      const geoData = await geoRes.json();
      if (geoData && geoData.address) {
        city = geoData.address.city || geoData.address.town || geoData.address.village || geoData.address.suburb || '';
        district = geoData.address.county || geoData.address.district || '';
        state = geoData.address.state || '';
        country = geoData.address.country || '';
        pincode = geoData.address.postcode || '';
        
        const locParts = [city, state, country].filter(Boolean);
        requestedLocation = locParts.length > 0 ? locParts.join(', ') : 'Geocoded Location';
      }
    } catch (err) {
      console.error('Reverse Geocode failed: ', err);
    }
  }

  // Get current Date & Time strings
  const appliedDate = moment().format('YYYY-MM-DD');
  const appliedTime = moment().format('hh:mm A');

  // Create new Leave Request
  const leave = await Leave.create({
    employeeId: req.employee._id,
    startDate,
    endDate,
    type,
    reason,
    status: 'Pending',
    // Extended fields
    employeeName: `${employee.firstName} ${employee.lastName}`,
    employeeEmail: employee.email,
    employeeDepartment: employee.department || 'N/A',
    employeeRole: employee.role || 'employee',
    employeeDesignation: employee.position || 'Employee',
    employeeProfilePhoto: employee.profileImage || '/images/hero-character.png',
    leaveCategory: ['Sick', 'Casual', 'Emergency', 'Paid', 'Unpaid', 'Maternity', 'Paternity', 'Comp Off', 'Work From Home', 'Other'].includes(type) ? type : 'Casual',
    leaveDuration: leaveDuration || 'Full Day',
    totalDays,
    halfDay: leaveDuration === 'Half Day',
    session: session || 'N/A',
    appliedDate,
    appliedTime,
    requestedLocation,
    city,
    district,
    state,
    country,
    pincode,
    emergencyContact: emergencyContact || '',
    workHandoverEmployee: workHandoverEmployee || '',
    currentApprovalStage: 'HR Review',
    timeline: [
      {
        title: 'Applied Leave',
        timestamp: new Date(),
        user: `${employee.firstName} ${employee.lastName}`,
        action: `Submitted a leave request of ${totalDays} day(s) from ${startMoment.format('DD MMM YYYY')} to ${endMoment.format('DD MMM YYYY')}`
      },
      {
        title: 'Pending Review',
        timestamp: new Date(),
        user: 'System',
        action: 'Leave request is currently waiting for manager and HR evaluation'
      }
    ]
  });

  res.status(201).json({
    success: true,
    data: leave
  });
});

// @desc    Get all leaves with pagination, searching, sorting, and filters
// @route   GET /api/leaves
// @access  Private
export const getLeaves = asyncHandler(async (req, res, next) => {
  let query = { deleted: { $ne: true } };

  // Role check: Employee gets own leaves; Admin gets all
  if (req.employee.role !== 'admin') {
    query.employeeId = req.employee._id;
  }

  // --- Filtering ---
  const { status, type, department, role, search, sortBy, page = 1, limit = 10, startDate, endDate, datePreset } = req.query;

  if (status) {
    query.status = status;
  }
  if (type) {
    query.type = type;
  }
  if (department) {
    query.employeeDepartment = { $regex: department, $options: 'i' };
  }
  if (role) {
    query.employeeRole = role;
  }

  // Date Filters
  if (datePreset) {
    const today = moment().startOf('day');
    if (datePreset === 'Today') {
      query.startDate = { $lte: today.endOf('day').toDate() };
      query.endDate = { $gte: today.startOf('day').toDate() };
    } else if (datePreset === 'Yesterday') {
      const yesterday = moment().subtract(1, 'days');
      query.startDate = { $lte: yesterday.endOf('day').toDate() };
      query.endDate = { $gte: yesterday.startOf('day').toDate() };
    } else if (datePreset === 'This Week') {
      query.startDate = { $lte: moment().endOf('week').toDate() };
      query.endDate = { $gte: moment().startOf('week').toDate() };
    } else if (datePreset === 'This Month') {
      query.startDate = { $lte: moment().endOf('month').toDate() };
      query.endDate = { $gte: moment().startOf('month').toDate() };
    } else if (datePreset === 'This Year') {
      query.startDate = { $lte: moment().endOf('year').toDate() };
      query.endDate = { $gte: moment().startOf('year').toDate() };
    }
  } else if (startDate && endDate) {
    query.startDate = { $lte: new Date(endDate) };
    query.endDate = { $gte: new Date(startDate) };
  }

  // Search filter
  if (search) {
    query.$or = [
      { employeeName: { $regex: search, $options: 'i' } },
      { employeeEmail: { $regex: search, $options: 'i' } },
      { employeeDepartment: { $regex: search, $options: 'i' } },
      { employeeDesignation: { $regex: search, $options: 'i' } }
    ];
  }

  // --- Sorting ---
  let sort = { appliedOn: -1 };
  if (sortBy) {
    if (sortBy === 'Oldest') sort = { appliedOn: 1 };
    else if (sortBy === 'Newest') sort = { appliedOn: -1 };
    else if (sortBy === 'Longest Leave') sort = { totalDays: -1 };
    else if (sortBy === 'Shortest Leave') sort = { totalDays: 1 };
    else if (sortBy === 'Recently Approved') sort = { updatedAt: -1, status: 'Approved' };
    else if (sortBy === 'Recently Rejected') sort = { updatedAt: -1, status: 'Rejected' };
    else if (sortBy === 'Employee Name A-Z') sort = { employeeName: 1 };
    else if (sortBy === 'Employee Name Z-A') sort = { employeeName: -1 };
  }

  // --- Pagination ---
  const currentPage = parseInt(page);
  const currentLimit = parseInt(limit);
  const skip = (currentPage - 1) * currentLimit;

  const total = await Leave.countDocuments(query);
  const leaves = await Leave.find(query)
    .populate('employeeId', 'firstName lastName empId profileImage email department designation weeklyOff shift position')
    .sort(sort)
    .skip(skip)
    .limit(currentLimit);

  res.status(200).json({
    success: true,
    count: leaves.length,
    total,
    totalPages: Math.ceil(total / currentLimit),
    currentPage,
    data: leaves
  });
});

// @desc    Approve or Reject Leave (Multi-Stage Workflow)
// @route   PUT /api/leaves/:id/status
// @access  Private (Admin)
export const updateLeaveStatus = asyncHandler(async (req, res, next) => {
  const { status, actionReason } = req.body;

  if (!['Approved', 'Rejected', 'Pending'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid status' });
  }

  const leave = await Leave.findById(req.params.id);
  if (!leave) {
    return res.status(404).json({ success: false, error: 'Leave request not found' });
  }

  // Fetch the admin details doing this action
  const adminEmployee = await Employee.findById(req.employee._id);

  // Perform multi-stage approval updates
  const newApprovalHistory = {
    actionBy: req.employee._id,
    name: adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin',
    role: req.employee.role,
    status: status,
    remarks: actionReason || '',
    timestamp: new Date()
  };

  leave.approvalHistory.push(newApprovalHistory);
  leave.actionBy = req.employee._id;
  leave.actionReason = actionReason || '';
  leave.status = status;
  leave.currentApprovalStage = status === 'Approved' ? 'Completed' : 'Rejected';
  leave.adminRemarks = actionReason || '';

  if (status === 'Approved') {
    leave.approvedBy = adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin';
    leave.timeline.push({
      title: 'Approved by Admin',
      timestamp: new Date(),
      user: adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin',
      action: `Approved the leave request with remarks: "${actionReason || 'None'}"`
    });
    leave.timeline.push({
      title: 'Completed',
      timestamp: new Date(),
      user: 'System',
      action: 'Leave request is fully processed and completed.'
    });
  } else {
    leave.rejectedBy = adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin';
    leave.timeline.push({
      title: 'Rejected by Admin',
      timestamp: new Date(),
      user: adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin',
      action: `Rejected the leave request with remarks: "${actionReason || 'None'}"`
    });
  }

  await leave.save();

  res.status(200).json({
    success: true,
    data: leave
  });
});

// @desc    Cancel or Withdraw applied leave
// @route   PUT /api/leaves/:id/cancel
// @access  Private (Employee)
export const cancelLeave = asyncHandler(async (req, res, next) => {
  const { reason } = req.body;
  const leave = await Leave.findById(req.params.id);

  if (!leave) {
    return res.status(404).json({ success: false, error: 'Leave request not found' });
  }

  // Ensure employee owns this leave
  if (leave.employeeId.toString() !== req.employee._id.toString()) {
    return res.status(401).json({ success: false, error: 'Not authorized to cancel this leave request' });
  }

  if (leave.status !== 'Pending') {
    return res.status(400).json({ success: false, error: 'Only pending leaves can be cancelled' });
  }

  leave.status = 'Cancelled';
  leave.cancellationReason = reason || '';
  leave.withdrawalReason = reason || '';
  leave.currentApprovalStage = 'Cancelled';
  
  const empName = leave.employeeName || 'Employee';
  leave.timeline.push({
    title: 'Cancelled',
    timestamp: new Date(),
    user: empName,
    action: `Cancelled/Withdrew this leave request. Reason: "${reason || 'No reason provided'}"`
  });

  await leave.save();

  res.status(200).json({
    success: true,
    data: leave
  });
});

// @desc    Bulk Approve Leaves
// @route   POST /api/leaves/bulk-approve
// @access  Private (Admin)
export const bulkApproveLeaves = asyncHandler(async (req, res, next) => {
  const { ids, remarks } = req.body;

  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ success: false, error: 'Please provide an array of leave IDs' });
  }

  const adminEmployee = await Employee.findById(req.employee._id);
  const adminName = adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin';

  const results = [];
  for (const id of ids) {
    const leave = await Leave.findById(id);
    if (leave && leave.status === 'Pending') {
      leave.status = 'Approved';
      leave.approvedBy = adminName;
      leave.currentApprovalStage = 'Completed';
      leave.adminRemarks = remarks || 'Approved via Bulk Action';
      leave.actionBy = req.employee._id;
      leave.actionReason = remarks || 'Approved via Bulk Action';

      leave.approvalHistory.push({
        actionBy: req.employee._id,
        name: adminName,
        role: req.employee.role,
        status: 'Approved',
        remarks: remarks || 'Approved via Bulk Action',
        timestamp: new Date()
      });

      leave.timeline.push({
        title: 'Approved by Admin',
        timestamp: new Date(),
        user: adminName,
        action: `Approved the leave request via bulk action. Remarks: "${remarks || 'Bulk Approval'}"`
      });
      leave.timeline.push({
        title: 'Completed',
        timestamp: new Date(),
        user: 'System',
        action: 'Leave request is fully processed and completed.'
      });

      await leave.save();
      results.push(id);
    }
  }

  res.status(200).json({
    success: true,
    message: `Successfully approved ${results.length} leaves`,
    data: results
  });
});

// @desc    Bulk Reject Leaves
// @route   POST /api/leaves/bulk-reject
// @access  Private (Admin)
export const bulkRejectLeaves = asyncHandler(async (req, res, next) => {
  const { ids, remarks } = req.body;

  if (!ids || !Array.isArray(ids)) {
    return res.status(400).json({ success: false, error: 'Please provide an array of leave IDs' });
  }

  const adminEmployee = await Employee.findById(req.employee._id);
  const adminName = adminEmployee ? `${adminEmployee.firstName} ${adminEmployee.lastName}` : 'Admin';

  const results = [];
  for (const id of ids) {
    const leave = await Leave.findById(id);
    if (leave && leave.status === 'Pending') {
      leave.status = 'Rejected';
      leave.rejectedBy = adminName;
      leave.currentApprovalStage = 'Rejected';
      leave.adminRemarks = remarks || 'Rejected via Bulk Action';
      leave.actionBy = req.employee._id;
      leave.actionReason = remarks || 'Rejected via Bulk Action';

      leave.approvalHistory.push({
        actionBy: req.employee._id,
        name: adminName,
        role: req.employee.role,
        status: 'Rejected',
        remarks: remarks || 'Rejected via Bulk Action',
        timestamp: new Date()
      });

      leave.timeline.push({
        title: 'Rejected by Admin',
        timestamp: new Date(),
        user: adminName,
        action: `Rejected the leave request via bulk action. Remarks: "${remarks || 'Bulk Rejection'}"`
      });

      await leave.save();
      results.push(id);
    }
  }

  res.status(200).json({
    success: true,
    message: `Successfully rejected ${results.length} leaves`,
    data: results
  });
});
