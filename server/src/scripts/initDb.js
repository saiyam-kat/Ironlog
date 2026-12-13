import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';

dotenv.config({ override: true });

const ok = await connectDB();
if (!ok) {
  process.exit(1);
}

const ping = await mongoose.connection.db.admin().ping();
console.log(`📦 [MongoDB] Ping OK (${JSON.stringify(ping)}) on host: ${mongoose.connection.host}`);
await mongoose.disconnect();
process.exit(0);
