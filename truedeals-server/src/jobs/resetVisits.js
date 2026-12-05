import cron from 'node-cron';
import DailyVisit from '../models/DailyVisit.js';

// Every night at 12:00 AM India time, all visitor records are deleted, so the count starts at 0.
export function startVisitResetJob() {
  cron.schedule(
    '0 0 * * *',
    async () => {
      try {
        const result = await DailyVisit.deleteMany({});
        console.log(`Visitor count reset (${result.deletedCount} records removed)`);
      } catch (err) {
        console.error('Visitor reset failed:', err);
      }
    },
    { timezone: 'Asia/Kolkata' }
  );
  console.log('Daily visitor reset scheduled (12:00 AM India time)');
}
