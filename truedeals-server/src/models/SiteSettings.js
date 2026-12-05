import mongoose from 'mongoose';

// One document holds the site-wide marquee line and the popup. Admins edit it from the panel.
const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'main', unique: true },
    marquee: {
      text: { type: String, default: '', maxlength: 200 },
      color: { type: String, default: '#dc2626' },
      enabled: { type: Boolean, default: false },
    },
    popup: {
      enabled: { type: Boolean, default: false },
      title: { type: String, default: '', maxlength: 120 },
      description: { type: String, default: '', maxlength: 500 },
      imageUrl: { type: String, default: '' },
      imageFileId: { type: String, default: '' },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
export default SiteSettings;
