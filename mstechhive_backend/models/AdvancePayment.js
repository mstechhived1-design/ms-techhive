import mongoose from 'mongoose';

const advancePaymentSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    reason: {
      type: String,
      required: true,
    },
    requestDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Deducted'],
      default: 'Pending',
    },
    adminRemarks: {
      type: String,
      default: '',
    },
    deductedMonth: {
      type: String, // e.g. "June 2026" or month/year identifier
      default: null
    }
  },
  { timestamps: true }
);

const AdvancePayment = mongoose.model('AdvancePayment', advancePaymentSchema);
export default AdvancePayment;
