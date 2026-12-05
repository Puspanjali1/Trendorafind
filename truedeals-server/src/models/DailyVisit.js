import mongoose from 'mongoose';

// One record per IP address per day. Repeat visits from the same IP don't add to the count.
// All records are deleted every night at midnight (India time).
const dailyVisitSchema = new mongoose.Schema({
  day: { type: String, required: true },
  ip: { type: String, required: true, maxlength: 64 },
  createdAt: { type: Date, default: Date.now },
});

dailyVisitSchema.index({ day: 1, ip: 1 }, { unique: true });

const DailyVisit = mongoose.model('DailyVisit', dailyVisitSchema);
export default DailyVisit;
