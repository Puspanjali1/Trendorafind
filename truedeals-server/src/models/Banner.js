import mongoose from 'mongoose';

// Images shown in the landing page carousel. Managed from the admin panel.
const bannerSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    imageKitFileId: { type: String, required: true },
    altText: { type: String, default: 'Offer banner', maxlength: 120 },
  },
  { timestamps: true }
);

const Banner = mongoose.model('Banner', bannerSchema);
export default Banner;
