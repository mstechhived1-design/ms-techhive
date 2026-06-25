import mongoose from 'mongoose';

const jobApplicationSchema = new mongoose.Schema({
  applicant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Applicant',
    required: [true, 'Applicant reference is required']
  },
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: [true, 'Job reference is required']
  },
  applicantName: {
    type: String,
    required: [true, 'Applicant name is required'],
    trim: true
  },
  applicantEmail: {
    type: String,
    required: [true, 'Applicant email is required'],
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  applicantPhone: {
    type: String,
    trim: true
  },
  resume: {
    url: String,
    filename: String
  },
  coverLetter: {
    type: String,
    trim: true
  },
  portfolio: {
    type: String,
    trim: true
  },
  linkedin: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'reviewing', 'shortlisted', 'rejected', 'hired'],
    default: 'pending'
  },
  notes: {
    type: String,
    trim: true
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Index for better query performance
jobApplicationSchema.index({ job: 1, createdAt: -1 });
jobApplicationSchema.index({ status: 1 });
jobApplicationSchema.index({ applicantEmail: 1 });
jobApplicationSchema.index({ applicant: 1, job: 1 }); // For duplicate checking

export default mongoose.model('JobApplication', jobApplicationSchema);

