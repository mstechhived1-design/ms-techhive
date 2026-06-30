import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Attendance from './models/Attendance.js';

dotenv.config();

const updateAttendance = async () => {
  const args = process.argv.slice(2);
  const isDryRun = args.includes('--dry-run');
  const isForce = args.includes('--force');

  const connectionString = process.env.MONGODB_URI || 'mongodb://localhost:27017/mstechhive';
  const isProductionDB = connectionString.includes('mongodb.net') || process.env.NODE_ENV === 'production';

  // Security Guard: Prevent running on production database without --force flag
  if (isProductionDB && !isForce) {
    console.error('\n❌ ERROR: Attempted to run database script on a production database or in production environment.');
    console.error('To override this protection, run the script with the --force flag:\n');
    console.error('   node test_update.js --force\n');
    process.exit(1);
  }

  try {
    console.log(`Connecting to database: ${connectionString.split('@').pop()}...`);
    await mongoose.connect(connectionString);
    
    const query = { "location.address": { $in: [null, ""] } };
    const update = { $set: { "location.address": "MSTechHive, Near Gurukul Vidyapeeth, Kadapa, Andhra Pradesh" } };

    // Count matching records first
    const matchCount = await Attendance.countDocuments(query);
    console.log(`Found ${matchCount} attendance records missing an address.`);

    if (isDryRun) {
      console.log('✨ DRY RUN: No changes were made to the database.');
      await mongoose.disconnect();
      process.exit(0);
    }

    if (matchCount > 0) {
      const result = await Attendance.updateMany(query, update);
      console.log(`Successfully updated ${result.modifiedCount} old attendance records with an address!`);
    } else {
      console.log('No records required updating.');
    }
    
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Script failed:', err);
    try {
      await mongoose.disconnect();
    } catch (dbErr) {}
    process.exit(1);
  }
};

updateAttendance();
