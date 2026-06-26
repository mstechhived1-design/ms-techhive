import mongoose from 'mongoose';

const payrollSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  month: {
    type: Number, // 1-12
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  baseSalary: {
    type: Number,
    required: true
  },
  monthlyBonus: {
    type: Number,
    default: 0
  },
  totalDaysInMonth: {
    type: Number,
    required: true
  },
  presentDays: {
    type: Number,
    default: 0
  },
  paidHolidays: {
    type: Number,
    default: 0
  },
  paidLeaves: {
    type: Number,
    default: 0
  },
  unpaidLeaves: {
    type: Number,
    default: 0
  },
  totalPayableDays: {
    type: Number,
    required: true
  },
  calculatedSalary: {
    type: Number,
    required: true
  },
  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee' // Admin who generated
  }
}, {
  timestamps: true
});

// Ensure only one payroll per employee per month
payrollSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

const Payroll = mongoose.model('Payroll', payrollSchema);

export default Payroll;
