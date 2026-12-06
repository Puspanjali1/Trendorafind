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
      buttonText: { type: String, default: '', maxlength: 40 },
      buttonUrl: { type: String, default: '', maxlength: 300 },
      updatedAt: { type: Date, default: null },
    },
    // Background music, shown to every visitor. Deleting it also turns off the party poppers.
    music: {
      url: { type: String, default: '' },
      fileId: { type: String, default: '' },
      partyPoppers: { type: Boolean, default: false },
      updatedAt: { type: Date, default: null },
    },
  },
  { timestamps: true }
);

const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
export default SiteSettings;
