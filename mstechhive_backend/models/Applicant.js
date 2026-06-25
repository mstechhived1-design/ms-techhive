import mongoose from 'mongoose';

const applicantSchema = new mongoose.Schema({
  // Unique applicant ID (auto-generated)
  applicantId: {
    type: String,
    unique: true,
    required: true
  },
  // Email is the primary identifier
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  // Full name
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  // Phone number (optional)
  phone: {
    type: String,
    trim: true
  },
  // Application history - tracks all applications by this user
  applications: [{
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true
    },
    jobApplication: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'JobApplication',
      required: true
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['pending', 'reviewing', 'shortlisted', 'rejected', 'hired'],
      default: 'pending'
    }
  }],
  // Additional profile information (updated from latest application)
  portfolio: {
    type: String,
    trim: true
  },
  linkedin: {
    type: String,
    trim: true
  },
  latestResume: {
    url: String,
    filename: String,
    uploadedAt: Date
  },
  // Account status
  status: {
    type: String,
    enum: ['active', 'blacklisted', 'hired'],
    default: 'active'
  },
  // Notes for internal use
  notes: String,
  // Last application date
  lastApplicationDate: Date
}, {
  timestamps: true
});

// Generate unique applicant ID before saving
applicantSchema.pre('save', async function(next) {
  if (this.isNew && !this.applicantId) {
    // Generate applicant ID in format: APP-YYYYMMDD-XXXX
    const date = new Date();
    const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
    
    // Find the last applicant created today
    const lastApplicant = await this.constructor.findOne({
      applicantId: new RegExp(`^APP-${dateStr}-`)
    }).sort({ applicantId: -1 });
    
    let counter = 1;
    if (lastApplicant) {
      const lastCounter = parseInt(lastApplicant.applicantId.split('-')[2]);
      counter = lastCounter + 1;
    }
    
    this.applicantId = `APP-${dateStr}-${counter.toString().padStart(4, '0')}`;
  }
  next();
});

// Method to check if applicant can apply for a job
applicantSchema.methods.canApplyForJob = function(jobId) {
  if (this.status === 'blacklisted') {
    return {
      canApply: false,
      reason: 'Your account has been restricted from applying'
    };
  }
  
  // Find previous application for this job
  const previousApplication = this.applications.find(
    app => app.job.toString() === jobId.toString()
  );
  
  if (!previousApplication) {
    return { canApply: true };
  }
  
  // Check if 3 months (90 days) have passed since last application
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
  
  if (previousApplication.appliedAt > threeMonthsAgo) {
    const canReapplyDate = new Date(previousApplication.appliedAt);
    canReapplyDate.setMonth(canReapplyDate.getMonth() + 3);
    
    return {
      canApply: false,
      reason: 'You have already applied for this position',
      previousApplicationDate: previousApplication.appliedAt,
      canReapplyDate: canReapplyDate,
      daysRemaining: Math.ceil((canReapplyDate - new Date()) / (1000 * 60 * 60 * 24))
    };
  }
  
  return { canApply: true, isPreviousApplicant: true };
};

// Method to add a new application
applicantSchema.methods.addApplication = function(jobId, applicationId, status = 'pending') {
  this.applications.push({
    job: jobId,
    jobApplication: applicationId,
    appliedAt: new Date(),
    status: status
  });
  this.lastApplicationDate = new Date();
};

// Method to update application status
applicantSchema.methods.updateApplicationStatus = function(applicationId, newStatus) {
  const application = this.applications.find(
    app => app.jobApplication.toString() === applicationId.toString()
  );
  if (application) {
    application.status = newStatus;
  }
};

// Indexes for better query performance
applicantSchema.index({ 'applications.job': 1 });
applicantSchema.index({ status: 1 });
applicantSchema.index({ lastApplicationDate: -1 });

export default mongoose.model('Applicant', applicantSchema);
