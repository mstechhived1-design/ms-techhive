import mongoose from 'mongoose';

const workStatusSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    morningPlan: {
      type: String,
      default: '',
    },
    morningSubmittedAt: {
      type: Date,
    },
    eveningReport: {
      type: String,
      default: '',
    },
    eveningSubmittedAt: {
      type: Date,
    },
    goals: {
      type: String,
      default: '',
    },
    completedWork: {
      type: String,
      default: '',
    },
    challenges: {
      type: String,
      default: '',
    },
    supportNeeded: {
      type: String,
      default: '',
    },
    tomorrowPlan: {
      type: String,
      default: '',
    },
    productivityScore: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    workProgressPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    feedbacks: [
      {
        context: {
          type: String,
          enum: ['General', 'Morning', 'Evening'],
          required: true,
        },
        message: {
          type: String,
          required: true,
        },
        rating: {
          type: Number,
          min: 1,
          max: 5,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    adminFeedback: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

workStatusSchema.index({ employeeId: 1, date: 1 }, { unique: true });

const WorkStatus = mongoose.model('WorkStatus', workStatusSchema);
export default WorkStatus;
