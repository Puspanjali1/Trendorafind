import mongoose from 'mongoose';

// Customer accounts. Address and pincode are added from the profile page after signup.
const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobileNumber: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    address: { type: String, default: '', trim: true, maxlength: 500 },
    pincode: { type: String, default: '' },
    avatarUrl: { type: String, default: '' },
    avatarFileId: { type: String, default: '' },
  },
  { timestamps: true }
);

const Customer = mongoose.model('Customer', customerSchema);
export default Customer;
