import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';

async function check() {
  try {
    await connectDB();
    await mongoose.connection.db.admin().ping();
    console.log(`✅ Connected to MongoDB Atlas! Database: ${mongoose.connection.name}`);
  } catch (err) {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}

check();
