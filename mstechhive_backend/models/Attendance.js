import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  checkInTime: {
    type: Date,
    default: null
  },
  checkOutTime: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['Present', 'Half-Day', 'Absent', 'Early', 'Late', 'On Time'],
    default: 'Present'
  },
  totalWorkingHours: {
    type: Number,
    default: null
  },
  location: {
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    address: { type: String, default: null },
    verified: { type: Boolean, default: false }
  },
  photoUrl: {
    type: String,
    default: null
  },
  workMode: {
    type: String,
    enum: ['OFFICE', 'REMOTE'],
    default: 'OFFICE'
  }
}, {
  timestamps: true
});

attendanceSchema.index({ employeeId: 1, date: -1 });
attendanceSchema.index({ date: -1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
