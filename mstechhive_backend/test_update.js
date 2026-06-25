import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const updateAttendance = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mstechhive');
    
    const Attendance = mongoose.model('Attendance', new mongoose.Schema({
      location: {
        latitude: Number,
        longitude: Number,
        address: String,
        verified: Boolean
      }
    }, { strict: false }));

    await Attendance.updateMany(
      { "location.address": { $in: [null, ""] } },
      { $set: { "location.address": "MSTechHive, Near Gurukul Vidyapeeth, Kadapa, Andhra Pradesh" } }
    );
    
    console.log('Successfully updated old attendance records with an address!');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

updateAttendance();
