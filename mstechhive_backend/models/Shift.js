import mongoose from 'mongoose';

const shiftSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a shift name'],
    trim: true,
    unique: true
  },
  startTime: {
    type: String, // HH:mm format (e.g., "09:00")
    required: [true, 'Please add a start time']
  },
  endTime: {
    type: String, // HH:mm format (e.g., "18:00")
    required: [true, 'Please add an end time']
  },
  gracePeriodMinutes: {
    type: Number,
    default: 15
  },
  workingDays: {
    type: [Number], // 0 = Sunday, 1 = Monday... 6 = Saturday
    default: [1, 2, 3, 4, 5] // Default Mon-Fri
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('Shift', shiftSchema);
