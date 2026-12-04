import cron from 'node-cron';
import Order from '../models/Order.js';
import { CANCEL_WINDOW_MS } from '../utils/constants.js';

// Runs every minute. Orders still "Ordered" after the 2-hour window become "Confirmed".
// Only Ordered orders are touched, so cancelled and later-stage orders are never changed.
// Running it more than once is harmless.
export function startConfirmationJob() {
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const cutoff = new Date(now.getTime() - CANCEL_WINDOW_MS);

      const result = await Order.updateMany(
        { status: 'Ordered', createdAt: { $lte: cutoff } },
        { $set: { status: 'Confirmed', confirmedAt: now, statusUpdatedAt: now } }
      );

      if (result.modifiedCount > 0) {
        console.log(`Auto-confirmed ${result.modifiedCount} order(s)`);
      }
    } catch (err) {
      console.error('Auto-confirmation job failed:', err);
    }
  });

  console.log('Auto-confirmation job scheduled');
}
