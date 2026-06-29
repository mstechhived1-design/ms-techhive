import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const EmployeeSchema = new mongoose.Schema({
  empId: {
    type: String,
    required: [true, 'Please add an employee ID'],
    unique: true,
    trim: true,
    uppercase: true,
  },
  firstName: {
    type: String,
    required: [true, 'Please add a first name'],
    trim: true,
  },
  lastName: {
    type: String,
    required: [true, 'Please add a last name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email',
    ],
  },
  phone: {
    type: String,
    trim: true,
  },
  position: {
    type: String,
    required: [true, 'Please add a position'],
    trim: true,
  },
  department: {
    type: String,
    trim: true,
  },
  shift: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Shift'
  },
  bio: {
    type: String,
    trim: true,
  },
  profileImage: {
    type: String,
    default: '/images/hero-character.png',
  },
  coverImage: {
    type: String,
  },
  galleryImages: [{
    type: String,
  }],
  achievements: [{
    title: String,
    description: String,
    date: Date,
  }],
  skills: [{
    type: String,
  }],
  socialLinks: {
    linkedin: String,
    github: String,
    portfolio: String,
    twitter: String,
    instagram: String,
    facebook: String,
    behance: String,
    dribbble: String,
  },
  password: {
    type: String,
    select: false,
  },
  passwordResetOTP: {
    type: String,
    select: false,
  },
  passwordResetOTPExpire: {
    type: Date,
    select: false,
  },
  themePreferences: {
    primaryColor: {
      type: String,
      default: '#D4AF37', // Default gold
    },
    backgroundColor: {
      type: String,
      default: '#000000', // Default black
    },
    textColor: {
      type: String,
      default: '#FFFFFF', // Default white
    },
    fontFamily: {
      type: String,
      default: 'default',
    },
    layoutStyle: {
      type: String,
      enum: ['default', 'minimal', 'creative', 'professional'],
      default: 'default',
    },
  },
  birthday: {
    type: Date,
  },
  joinDate: {
    type: Date,
    default: Date.now,
  },
  // --- MS Tracker specific fields ---
  baseSalary: {
    type: Number,
    default: 0,
  },
  isWFH: {
    type: Boolean,
    default: false,
  },
  hasConsentedToTracking: {
    type: Boolean,
    default: false,
  },
  role: {
    type: String,
    enum: ['employee', 'admin'],
    default: 'employee',
  },
  // ----------------------------------
  status: {
    type: String,
    enum: ['active', 'inactive', 'on leave', 'former', 'Active', 'Inactive', 'On Leave'],
    default: 'active',
  },
  salaryStructure: {
    baseSalary: { type: Number, default: 0 },
    allowances: { type: Number, default: 0 },
    deductions: { type: Number, default: 0 },
    deductPF: { type: Boolean, default: false },
    deductESI: { type: Boolean, default: false },
    salaryPerAnnum: { type: String, default: "" },
    monthlyBonus: { type: Number, default: 0 },
  },
  incrementHistory: [
    {
      date: { type: Date, default: Date.now },
      previousSalary: Number,
      newSalary: Number,
      reason: String,
    }
  ],
  businessRole: {
    type: String,
    enum: [
      'Super Admin',
      'Founder & CEO',
      'CMO',
      'Chief Financial Officer (CFO)',
      'Marketing Manager',
      'HR Manager',
      'Sales Manager',
      'Trainer',
      'Developer',
      'Accounts',
      'BPO Executive',
      'Intern',
      'Hospital Visit Teams',
      'Employee'
    ],
    default: 'Employee'
  },
  canWorkFromHome: {
    type: Boolean,
    default: false
  },
  phoneNumber: {
    type: String,
    trim: true
  },
  designation: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  employeeId: {
    type: String,
    trim: true,
    sparse: true
  },
  bankName: {
    type: String,
    trim: true
  },
  bankAccount: {
    type: String,
    trim: true
  },
  pan: {
    type: String,
    trim: true
  },
  digitalSignature: {
    type: String,
    trim: true,
    default: null
  },
  fatherName: {
    type: String,
    trim: true
  },
  gender: {
    type: String,
    enum: ['MALE', 'FEMALE', 'OTHER', ''],
    default: ''
  },
  aadharNumber: {
    type: String,
    trim: true
  },
  dateOfJoining: {
    type: String,
    trim: true
  },
  confirmationDate: {
    type: String,
    trim: true
  },
  resignationDate: {
    type: String,
    trim: true
  },
  branch: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    trim: true
  },
  scale: {
    type: String,
    trim: true
  },
  payMode: {
    type: String,
    enum: ['TRANSFER', 'CASH', 'CHEQUE', ''],
    default: 'TRANSFER'
  },
  correspondenceAddress: {
    type: String,
    trim: true
  },
  permanentAddress: {
    type: String,
    trim: true
  },
  workLocation: {
    type: String,
    trim: true
  },
  companyAddress: {
    type: String,
    trim: true
  },
  pfAccount: {
    type: String,
    trim: true
  },
  esiAccount: {
    type: String,
    trim: true
  },
  uan: {
    type: String,
    trim: true
  },
  weeklyOff: {
    type: String,
    trim: true
  },
  daysOff: {
    type: Number,
    default: 0
  },
  paidHolidays: {
    type: Number,
    default: 0
  },
  unpaidHolidays: {
    type: Number,
    default: 0
  },
  absentDays: {
    type: Number,
    default: 0
  },
  compensableDays: {
    type: Number,
    default: 0
  },
  paidLeaves: {
    type: Number,
    default: 0
  },
  basicSalary: {
    type: Number,
    default: 20000
  },
  educationalDocuments: [{
    name: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadDate: {
      type: Date,
      default: Date.now
    },
    size: {
      type: Number
    },
    mimeType: {
      type: String
    }
  }],
  professionalDocuments: [{
    name: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadDate: {
      type: Date,
      default: Date.now
    },
    size: {
      type: Number
    },
    mimeType: {
      type: String
    }
  }],
  personalDocuments: [{
    name: {
      type: String,
      required: true
    },
    originalName: {
      type: String,
      required: true
    },
    url: {
      type: String,
      required: true
    },
    uploadDate: {
      type: Date,
      default: Date.now
    },
    size: {
      type: Number
    },
    mimeType: {
      type: String
    }
  }],
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Encrypt password using bcrypt before saving
EmployeeSchema.pre('save', async function (next) {
  // Update the updatedAt field
  this.updatedAt = Date.now();

  // Sync dateOfJoining with joinDate if set
  if (this.joinDate) {
    const joinDateObj = new Date(this.joinDate);
    if (!isNaN(joinDateObj.getTime())) {
      this.dateOfJoining = joinDateObj.toISOString().split('T')[0];
    }
  }
  
  // Hash password if it's been modified
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
  
  next();
});

// Match employee entered password to hashed password in database
EmployeeSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate next employee ID
EmployeeSchema.statics.getNextEmpId = async function () {
  const employees = await this.find({}, 'empId');
  let maxNumber = 0;
  
  for (const emp of employees) {
    if (emp.empId && emp.empId.toUpperCase().startsWith('EMP')) {
      const numStr = emp.empId.toUpperCase().replace('EMP', '').replace(/[^0-9]/g, '');
      const num = parseInt(numStr, 10);
      if (!isNaN(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  }
  
  const nextNumber = maxNumber + 1;
  return `EMP${String(nextNumber).padStart(3, '0')}`;
};

// Generate password reset OTP
EmployeeSchema.methods.generatePasswordResetOTP = function () {
  // Generate 6-digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();

  // Store OTP (no hashing needed for better admin visibility)
  this.passwordResetOTP = otp;

  // Set expire time (15 minutes)
  this.passwordResetOTPExpire = Date.now() + 15 * 60 * 1000;

  return otp;
};

// Index for better query performance
EmployeeSchema.index({ status: 1 });

export default mongoose.model('Employee', EmployeeSchema);

