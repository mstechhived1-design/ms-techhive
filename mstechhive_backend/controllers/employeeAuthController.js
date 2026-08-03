import asyncHandler from '../middleware/asyncHandler.js';
import Employee from '../models/Employee.js';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// @desc    Login employee (with Main Admin fallback integration)
// @route   POST /api/employee-auth/login
// @access  Public
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, error: 'Please provide an email and password' });
  }

  // 1. Check if the user is a system user in the User collection
  const adminUser = await User.findOne({ email }).select('+password');
  
  if (adminUser) {
    const isMatch = await adminUser.matchPassword(password);
    if (isMatch) {
      // Admin authenticated! Find or create their Employee profile
      let employee = await Employee.findOne({ email }).populate('shift');
      const isSystemAdmin = adminUser.role === 'admin' || adminUser.role === 'hr';
      
      if (!employee) {
        const nameParts = adminUser.name.split(' ');
        const autoEmpId = await Employee.getNextEmpId();
        employee = new Employee({
          empId: autoEmpId,
          firstName: nameParts[0],
          lastName: nameParts[1] || 'Admin',
          email: adminUser.email,
          position: adminUser.role === 'admin' ? 'System Administrator' : 'HR Manager',
          role: isSystemAdmin ? 'admin' : 'employee',
          password: password, // Store password to keep Employee model validations happy
          createdBy: adminUser._id
        });
        await employee.save();
      } else {
        // Sync role and password in Employee collection to match system user
        employee.role = isSystemAdmin ? 'admin' : 'employee';
        employee.password = password; // Pre-save hook will hash it
        await employee.save();
      }
      
      // Create token using User ID so they can pass admin auth middleware checks
      const token = jwt.sign(
        { id: adminUser._id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );
      
      employee.password = undefined;
      return res.status(200).json({ success: true, token, data: employee });
    } else {
      // If password check fails for the system user, reject immediately
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }
  }

  // 2. Fall back to standard employee authentication
  let employee = await Employee.findOne({ email }).select('+password').populate('shift');

  if (!employee) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  if (!employee.password) {
    return res.status(401).json({ success: false, error: 'Password not set. Please contact administrator.' });
  }

  const isMatch = await employee.matchPassword(password);
  if (!isMatch) {
    return res.status(401).json({ success: false, error: 'Invalid credentials' });
  }

  // Create token
  const token = jwt.sign(
    { id: employee._id, empId: employee.empId, type: 'employee' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE }
  );

  employee.password = undefined;

  res.status(200).json({ success: true, token, data: employee });
});

// @desc    Get current logged in employee
// @route   GET /api/employee-auth/me
// @access  Private (Employee)
export const getMe = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findById(req.employee.id).populate('shift');

  res.status(200).json({
    success: true,
    data: employee,
  });
});

// @desc    Update employee profile (self)
// @route   PUT /api/employee-auth/profile
// @access  Private (Employee)
export const updateProfile = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findById(req.employee.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Update employee (excluding sensitive/admin-only fields)
  const fieldsToUpdate = {
    // Basic info
    firstName: req.body.firstName,
    lastName: req.body.lastName,
    phone: req.body.phone,
    bio: req.body.bio,
    skills: req.body.skills,
    socialLinks: req.body.socialLinks,
    profileImage: req.body.profileImage,
    coverImage: req.body.coverImage,
    galleryImages: req.body.galleryImages,
    achievements: req.body.achievements,
    birthday: req.body.birthday,
    themePreferences: req.body.themePreferences,
    // Personal details
    phoneNumber: req.body.phoneNumber,
    fatherName: req.body.fatherName,
    gender: req.body.gender,
    aadharNumber: req.body.aadharNumber,
    location: req.body.location,
    correspondenceAddress: req.body.correspondenceAddress,
    permanentAddress: req.body.permanentAddress,
    // Financial / bank details
    bankName: req.body.bankName,
    bankAccount: req.body.bankAccount,
    pan: req.body.pan,
    pfAccount: req.body.pfAccount,
    esiAccount: req.body.esiAccount,
    uan: req.body.uan,
    digitalSignature: req.body.digitalSignature,
    // Employment & Documents
    businessRole: req.body.businessRole,
    designation: req.body.designation,
    department: req.body.department,
    payMode: req.body.payMode,
    educationalDocuments: req.body.educationalDocuments,
    professionalDocuments: req.body.professionalDocuments,
    personalDocuments: req.body.personalDocuments,
  };

  // Remove undefined fields and empty strings for optional fields
  Object.keys(fieldsToUpdate).forEach((key) => {
    if (fieldsToUpdate[key] === undefined || fieldsToUpdate[key] === '') {
      delete fieldsToUpdate[key];
    }
  });

  // Handle achievements dates
  if (fieldsToUpdate.achievements && Array.isArray(fieldsToUpdate.achievements)) {
    fieldsToUpdate.achievements = fieldsToUpdate.achievements.map(a => ({
      ...a,
      date: (a.date === '' || a.date === null) ? undefined : a.date
    }));
  }

  try {
    const updatedEmployee = await Employee.findByIdAndUpdate(
      req.employee.id,
      fieldsToUpdate,
      {
        new: true,
        runValidators: true,
      }
    );

    res.status(200).json({
      success: true,
      data: updatedEmployee,
    });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'Update failed'
    });
  }
});

// @desc    Change password
// @route   PUT /api/employee-auth/change-password
// @access  Private (Employee)
export const changePassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: 'Please provide current and new password',
    });
  }

  const employee = await Employee.findById(req.employee.id).select('+password');

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Check current password
  const isMatch = await employee.matchPassword(currentPassword);

  if (!isMatch) {
    return res.status(401).json({
      success: false,
      error: 'Current password is incorrect',
    });
  }

  // Update password
  employee.password = newPassword;
  await employee.save();

  res.status(200).json({
    success: true,
    message: 'Password updated successfully',
  });
});

// @desc    Request password reset (generates OTP)
// @route   POST /api/employee-auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      error: 'Please provide an email address',
    });
  }

  const employee = await Employee.findOne({ email });

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'No employee found with this email address',
    });
  }

  // Generate OTP
  const otp = employee.generatePasswordResetOTP();
  await employee.save();

  res.status(200).json({
    success: true,
    message: 'Password reset OTP generated. Please check with admin for the OTP.',
    // Don't send OTP in response for security
  });
});

// @desc    Verify OTP
// @route   POST /api/employee-auth/verify-otp
// @access  Public
export const verifyOTP = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({
      success: false,
      error: 'Please provide email and OTP',
    });
  }

  const employee = await Employee.findOne({ email }).select(
    '+passwordResetOTP +passwordResetOTPExpire'
  );

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Invalid request',
    });
  }

  // Check if OTP exists and is not expired
  if (!employee.passwordResetOTP || !employee.passwordResetOTPExpire) {
    return res.status(400).json({
      success: false,
      error: 'No active password reset request found',
    });
  }

  if (employee.passwordResetOTPExpire < Date.now()) {
    return res.status(400).json({
      success: false,
      error: 'OTP has expired. Please request a new one.',
    });
  }

  if (employee.passwordResetOTP !== otp) {
    return res.status(401).json({
      success: false,
      error: 'Invalid OTP',
    });
  }

  res.status(200).json({
    success: true,
    message: 'OTP verified successfully',
  });
});

// @desc    Reset password with OTP
// @route   POST /api/employee-auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.status(400).json({
      success: false,
      error: 'Please provide email, OTP, and new password',
    });
  }

  const employee = await Employee.findOne({ email }).select(
    '+password +passwordResetOTP +passwordResetOTPExpire'
  );

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Invalid request',
    });
  }

  // Check if OTP exists and is not expired
  if (!employee.passwordResetOTP || !employee.passwordResetOTPExpire) {
    return res.status(400).json({
      success: false,
      error: 'No active password reset request found',
    });
  }

  if (employee.passwordResetOTPExpire < Date.now()) {
    return res.status(400).json({
      success: false,
      error: 'OTP has expired. Please request a new one.',
    });
  }

  if (employee.passwordResetOTP !== otp) {
    return res.status(401).json({
      success: false,
      error: 'Invalid OTP',
    });
  }

  // Update password
  employee.password = newPassword;
  employee.passwordResetOTP = undefined;
  employee.passwordResetOTPExpire = undefined;
  await employee.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully',
  });
});

// @desc    Get all colleagues (employees except self)
// @route   GET /api/employee-auth/colleagues
// @access  Private (Employee)
export const getColleagues = asyncHandler(async (req, res, next) => {
  const employees = await Employee.find({ _id: { $ne: req.employee.id } }).select('-password -passwordResetOTP -passwordResetOTPExpire');
  res.status(200).json({
    success: true,
    data: employees,
  });
});


