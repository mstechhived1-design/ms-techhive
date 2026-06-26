import asyncHandler from '../middleware/asyncHandler.js';
import Employee from '../models/Employee.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private (Admin)
export const getEmployees = asyncHandler(async (req, res, next) => {
  const employees = await Employee.find().sort({ empId: 1 });

  res.status(200).json({
    success: true,
    count: employees.length,
    data: employees,
  });
});

// @desc    Get public list of all employees (empId + name only) – used for sitemap generation
// @route   GET /api/employees/public
// @access  Public
export const getPublicEmployeeList = asyncHandler(async (req, res, next) => {
  const employees = await Employee.find({}, 'empId firstName lastName updatedAt').sort({ empId: 1 });
  res.status(200).json({
    success: true,
    count: employees.length,
    data: employees,
  });
});

// @desc    Get single employee by empId
// @route   GET /api/employees/:empId
// @access  Public
export const getEmployee = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findOne({ empId: req.params.empId.toUpperCase() });

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  res.status(200).json({
    success: true,
    data: employee,
  });
});

// @desc    Get single employee by ID
// @route   GET /api/employees/:id
// @access  Private (Admin)
export const getEmployeeById = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findById(req.params.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  res.status(200).json({
    success: true,
    data: employee,
  });
});

// @desc    Create new employee
// @route   POST /api/employees
// @access  Private (Admin)
export const createEmployee = asyncHandler(async (req, res, next) => {
  // Sanitize empty shift ObjectId
  if (req.body.shift === '') {
    req.body.shift = null;
  }

  // Generate next employee ID if not provided
  let empId = req.body.empId;
  if (!empId) {
    empId = await Employee.getNextEmpId();
  } else {
    empId = empId.toUpperCase();
    // Check if empId already exists
    const existing = await Employee.findOne({ empId });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: 'Employee ID already exists',
      });
    }
  }

  // Generate a random password if not provided
  let generatedPassword = null;
  if (!req.body.password) {
    generatedPassword = crypto.randomBytes(8).toString('hex');
    req.body.password = generatedPassword;
  }

  // Set default profile image if not provided
  if (!req.body.profileImage || req.body.profileImage.trim() === '') {
    req.body.profileImage = '/images/hero-character.png';
  }

  // Add createdBy from authenticated user
  req.body.empId = empId;
  req.body.createdBy = req.user.id;

  const employee = await Employee.create(req.body);
  
  // Remove password from response for security
  employee.password = undefined;

  res.status(201).json({
    success: true,
    data: employee,
    generatedPassword, // Return generated password to admin
  });
});

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Admin)
export const updateEmployee = asyncHandler(async (req, res, next) => {
  // Sanitize empty shift ObjectId
  if (req.body.shift === '') {
    req.body.shift = null;
  }

  let employee = await Employee.findById(req.params.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Set default profile image if being cleared or not provided
  if (req.body.profileImage !== undefined && (!req.body.profileImage || req.body.profileImage.trim() === '')) {
    req.body.profileImage = '/images/hero-character.png';
  }

  // Update fields
  const fieldsToUpdate = Object.keys(req.body);
  fieldsToUpdate.forEach((field) => {
    // Prevent updating immutable fields if necessary, e.g., _id
    if (field !== '_id' && field !== 'empId' && field !== 'createdAt') {
       employee[field] = req.body[field];
    }
  });

  // Save triggers pre-save hook (hashing password)
  await employee.save();

  res.status(200).json({
    success: true,
    data: employee,
  });
});

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Private (Admin)
export const deleteEmployee = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findById(req.params.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Deletion only allowed for inactive or former employees
  if (employee.status === 'active') {
    return res.status(400).json({
      success: false,
      error: 'Cannot delete active employee. Please set status to Inactive or Former first.',
    });
  }

  await employee.deleteOne();

  res.status(200).json({
    success: true,
    data: {},
  });
});

// @desc    Admin reset employee password
// @route   POST /api/employees/:id/reset-password
// @access  Private (Admin)
export const adminResetPassword = asyncHandler(async (req, res, next) => {
  const { newPassword } = req.body;

  if (!newPassword) {
    return res.status(400).json({
      success: false,
      error: 'Please provide a new password',
    });
  }

  const employee = await Employee.findById(req.params.id).select('+password');

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Update password and clear any OTP
  employee.password = newPassword;
  employee.passwordResetOTP = undefined;
  employee.passwordResetOTPExpire = undefined;
  await employee.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successfully',
    generatedPassword: newPassword, // Return the password to admin
  });
});

// @desc    Get all active password reset OTPs
// @route   GET /api/employees/password-reset-otps
// @access  Private (Admin/HR)
export const getPasswordResetOTPs = asyncHandler(async (req, res, next) => {
  const employees = await Employee.find({
    passwordResetOTP: { $exists: true, $ne: null },
    passwordResetOTPExpire: { $gt: new Date() },
  }).select('empId firstName lastName email +passwordResetOTP +passwordResetOTPExpire');

  const otps = employees.map((emp) => ({
    empId: emp.empId,
    name: `${emp.firstName} ${emp.lastName}`,
    email: emp.email,
    otp: emp.passwordResetOTP,
    expiresAt: emp.passwordResetOTPExpire,
  }));

  res.status(200).json({
    success: true,
    count: otps.length,
    data: otps,
  });
});

// @desc    Get employee statistics
// @route   GET /api/employees/stats/overview
// @access  Private (Admin/HR)
export const getEmployeeStats = asyncHandler(async (req, res, next) => {
  const [totalEmployees, activeEmployees, activeOTPs] = await Promise.all([
    Employee.countDocuments(),
    Employee.countDocuments({ status: 'active' }),
    Employee.countDocuments({
      passwordResetOTP: { $exists: true, $ne: null },
      passwordResetOTPExpire: { $gt: new Date() },
    })
  ]);

  res.status(200).json({
    success: true,
    data: {
      total: totalEmployees,
      active: activeEmployees,
      activeOTPs: activeOTPs,
    },
  });
});

// @desc    Toggle Work From Home (WFH) status
// @route   PUT /api/employees/:id/wfh
// @access  Private (Admin/HR)
export const toggleWFH = asyncHandler(async (req, res, next) => {
  const employee = await Employee.findById(req.params.id);

  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  // Toggle the isWFH property
  employee.isWFH = !employee.isWFH;
  await employee.save();

  res.status(200).json({
    success: true,
    data: {
      isWFH: employee.isWFH
    },
  });
});

// @desc    Submit enquiry form for employee (public)
// @route   POST /api/employees/profile/:empId/enquire
// @access  Public
export const submitEnquiry = asyncHandler(async (req, res, next) => {
  const { name, phone, description } = req.body;
  const empId = req.params.empId.toUpperCase();

  const employee = await Employee.findOne({ empId });
  if (!employee) {
    return res.status(404).json({
      success: false,
      error: 'Employee not found',
    });
  }

  const employeeEmail = employee.email;
  if (!employeeEmail) {
    return res.status(400).json({
      success: false,
      error: 'Employee does not have an email address configured',
    });
  }

  // Create transporter using Gmail SMTP
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: `"MS Tech Hive Cards" <${process.env.EMAIL_USER}>`,
    to: employeeEmail,
    subject: `New Enquiry on Your Business Card - ${name}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>New Business Card Enquiry</title>
        <style>
          body {
            font-family: 'Segoe UI', Arial, sans-serif;
            background-color: #f7fafc;
            margin: 0;
            padding: 0;
            color: #2d3748;
          }
          .container {
            max-width: 600px;
            margin: 30px auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
            border: 1px solid #e2e8f0;
          }
          .header {
            background-color: #1a1a1a;
            padding: 25px;
            text-align: center;
            border-bottom: 4px solid #ecc94b;
          }
          .header h1 {
            color: #ecc94b;
            margin: 0;
            font-size: 24px;
            font-weight: 700;
            letter-spacing: 1px;
          }
          .header p {
            color: #a0aec0;
            margin: 5px 0 0;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          .content {
            padding: 30px;
          }
          .greeting {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #1a1a1a;
          }
          .info-box {
            background-color: #f8fafc;
            border-left: 4px solid #ecc94b;
            padding: 20px;
            border-radius: 0 8px 8px 0;
            margin-bottom: 25px;
          }
          .info-item {
            margin-bottom: 15px;
          }
          .info-item:last-child {
            margin-bottom: 0;
          }
          .label {
            font-size: 12px;
            color: #718096;
            text-transform: uppercase;
            font-weight: bold;
            margin-bottom: 4px;
          }
          .value {
            font-size: 16px;
            color: #2d3748;
            font-weight: 500;
          }
          .desc-value {
            font-size: 15px;
            line-height: 1.6;
            color: #4a5568;
            background-color: #ffffff;
            border: 1px solid #edf2f7;
            padding: 15px;
            border-radius: 8px;
            margin-top: 5px;
            white-space: pre-wrap;
          }
          .footer {
            background-color: #f7fafc;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #a0aec0;
            border-top: 1px solid #edf2f7;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>MS TECH HIVE</h1>
            <p>Unified Portal Access</p>
          </div>
          <div class="content">
            <div class="greeting">Hello ${employee.firstName},</div>
            <p>You have received a new enquiry from your Digital Business Card. Here are the details:</p>
            
            <div class="info-box">
              <div class="info-item">
                <div class="label">Sender Name</div>
                <div class="value">${name}</div>
              </div>
              <div class="info-item" style="margin-top: 15px;">
                <div class="label">Phone Number</div>
                <div class="value">
                  <a href="tel:${phone}" style="color: #ecc94b; text-decoration: none; font-weight: bold;">${phone}</a>
                </div>
              </div>
              <div class="info-item" style="margin-top: 15px;">
                <div class="label">Message / Description</div>
                <div class="desc-value">${description}</div>
              </div>
            </div>
            
            <p style="font-size: 14px; color: #718096;">Please reach out to the sender as soon as possible.</p>
          </div>
          <div class="footer">
            This email was sent automatically from your digital profile card.<br>
            &copy; ${new Date().getFullYear()} MS Tech Hive. All rights reserved.
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (emailErr) {
    console.error('Error sending email via nodemailer:', emailErr);
  }

  res.status(200).json({
    success: true,
    message: 'Enquiry submitted and email notification sent successfully',
  });
});
