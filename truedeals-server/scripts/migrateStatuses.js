// One-time migration: converts existing orders to the new status names.
// Run once: npm run migrate:statuses
//   Pending    -> Ordered
//   Dispatched -> Out for Delivery
// Confirmed, Delivered, and Cancelled are unchanged.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Order from '../src/models/Order.js';

dotenv.config();

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI must be set in .env');
  process.exit(1);
}

const MAP = {
  Pending: 'Ordered',
  Dispatched: 'Out for Delivery',
};

await mongoose.connect(process.env.MONGODB_URI);

let total = 0;
for (const [oldStatus, newStatus] of Object.entries(MAP)) {
  // Uses the raw collection so the enum check doesn't block old values.
  const result = await Order.collection.updateMany(
    { status: oldStatus },
    { $set: { status: newStatus } }
  );
  total += result.modifiedCount;
  console.log(`${oldStatus} -> ${newStatus}: ${result.modifiedCount} order(s)`);
}

console.log(`Done. ${total} order(s) updated.`);
await mongoose.disconnect();
