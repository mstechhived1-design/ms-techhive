import mongoose from 'mongoose';

const leaveSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  type: {
    type: String,
    required: true,
    default: 'Casual'
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Cancelled', 'Withdrawn'],
    default: 'Pending'
  },
  reason: {
    type: String,
    required: true
  },
  appliedOn: {
    type: Date,
    default: Date.now
  },
  actionBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee'
  },
  actionReason: {
    type: String
  },
  // --- Extended Fields ---
  leaveNumber: {
    type: String,
    sparse: true
  },
  employeeName: { type: String },
  employeeEmail: { type: String },
  employeeDepartment: { type: String },
  employeeRole: { type: String },
  employeeDesignation: { type: String },
  employeeProfilePhoto: { type: String },
  leaveCategory: {
    type: String,
    enum: ['Sick', 'Casual', 'Emergency', 'Paid', 'Unpaid', 'Maternity', 'Paternity', 'Comp Off', 'Work From Home', 'Other'],
    default: 'Casual'
  },
  leaveDuration: {
    type: String,
    enum: ['Full Day', 'Half Day'],
    default: 'Full Day'
  },
  totalDays: {
    type: Number,
    default: 1
  },
  halfDay: {
    type: Boolean,
    default: false
  },
  session: {
    type: String,
    enum: ['Morning', 'Afternoon', 'N/A'],
    default: 'N/A'
  },
  appliedDate: { type: String },
  appliedTime: { type: String },
  requestedLocation: { type: String },
  city: { type: String },
  district: { type: String },
  state: { type: String },
  country: { type: String },
  pincode: { type: String },
  emergencyContact: { type: String },
  workHandoverEmployee: { type: String },
  attachmentFiles: [{ type: String }],
  approvalHistory: [{
    actionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    name: { type: String },
    role: { type: String },
    status: { type: String },
    remarks: { type: String },
    timestamp: { type: Date, default: Date.now }
  }],
  currentApprovalStage: {
    type: String,
    default: 'Team Lead Review'
  },
  approvedBy: { type: String },
  rejectedBy: { type: String },
  adminRemarks: { type: String },
  cancellationReason: { type: String },
  withdrawalReason: { type: String },
  leaveBalanceBefore: { type: Number },
  leaveBalanceAfter: { type: Number },
  timeline: [{
    title: { type: String },
    timestamp: { type: Date, default: Date.now },
    user: { type: String },
    action: { type: String }
  }],
  notifications: [{
    message: { type: String },
    read: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now }
  }],
  lastViewedByAdmin: {
    type: Boolean,
    default: false
  },
  archived: {
    type: Boolean,
    default: false
  },
  deleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

leaveSchema.index({ employeeId: 1, status: 1 });
leaveSchema.index({ startDate: -1, endDate: -1 });

// Autogenerate unique leaveNumber prefix on save
leaveSchema.pre('save', async function (next) {
  if (this.isNew && !this.leaveNumber) {
    const count = await mongoose.model('Leave').countDocuments();
    this.leaveNumber = `LV-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

const Leave = mongoose.model('Leave', leaveSchema);

export default Leave;
