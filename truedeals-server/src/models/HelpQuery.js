import mongoose from 'mongoose';

const helpQuerySchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 80 },
    mobileNumber: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    isResolved: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

helpQuerySchema.index({ createdAt: -1 });

const HelpQuery = mongoose.model('HelpQuery', helpQuerySchema);
export default HelpQuery;
