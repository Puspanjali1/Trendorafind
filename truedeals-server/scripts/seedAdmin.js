// Creates the admin account, or resets its password if the account already exists.
// Run: npm run seed:admin
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import Admin from '../src/models/Admin.js';

dotenv.config();

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  process.exit(1);
}

if (ADMIN_PASSWORD.length < 12) {
  console.error('ADMIN_PASSWORD must be at least 12 characters');
  process.exit(1);
}

await mongoose.connect(MONGODB_URI);

const email = ADMIN_EMAIL.trim().toLowerCase();
const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

// Creates the admin if missing, or updates the password if it exists.
const existed = await Admin.exists({ email });
await Admin.findOneAndUpdate({ email }, { email, passwordHash }, { upsert: true });

console.log(existed ? `Password reset for ${email}.` : `Admin ${email} created.`);
console.log(`Database used: ${mongoose.connection.name}`);
console.log('Now remove ADMIN_PASSWORD from your .env file.');

await mongoose.disconnect();
