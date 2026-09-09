import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import connectDB from '../config/database.js';

// Load env vars
dotenv.config();

const seedAdmin = async () => {
  try {
    // Connect to database
    await connectDB();
    console.log('MongoDB Connected');

    const adminEmail = 'admin@mstechhive.com';
    const adminPassword = 'MSDEV0204';

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email: adminEmail }).select('+password');

    if (existingAdmin) {
      console.log('Admin user already exists');

      let passwordUpdated = false;

      // Check if password exists or is incorrect
      if (!existingAdmin.password) {
        console.log('Admin password is missing, setting it');
        existingAdmin.password = adminPassword;
        passwordUpdated = true;
      } else {
        // Verify password is correct
        const isMatch = await existingAdmin.matchPassword(adminPassword);
        
        if (!isMatch) {
          console.log('Admin password is incorrect, resetting it');
          existingAdmin.password = adminPassword;
          passwordUpdated = true;
        }
      }

      // Ensure role and name are correct
      if (existingAdmin.role !== 'admin' || existingAdmin.name !== 'Admin') {
         existingAdmin.role = 'admin';
         existingAdmin.name = 'Admin';
         passwordUpdated = true; // reusing flag to force save
      }

      if (passwordUpdated) {
        await existingAdmin.save();
        console.log('Admin user verified and updated');
      } else {
        console.log('Admin user is up to date');
      }
    } else {
      // Create admin user
      const admin = await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
      });
      console.log('Admin user created successfully:', admin.email);
    }

    console.log('Admin seeding completed');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();
