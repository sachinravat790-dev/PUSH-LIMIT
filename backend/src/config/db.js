import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Configures Mongoose defaults and connects to MongoDB.
 * Note: Boundary NoSQL injection sanitization is enforced in Express (`noSqlSanitizer` + Zod)
 * so internal server-side operators ($in, $ne, $or) remain functional.
 */
export async function connectDB() {
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(env.MONGODB_URI, {
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 5000,
    maxPoolSize: 20,
  });

  return conn;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
