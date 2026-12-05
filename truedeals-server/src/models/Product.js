import mongoose from 'mongoose';

// One photo: the ImageKit URL plus the file ID needed to delete it later.
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    fileId: { type: String, required: true },
  },
  { _id: false }
);

// A color option with its own photos (up to 7 per color, enforced in the controller).
const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
    hex: { type: String, default: '#000000' },
    images: { type: [imageSchema], default: [] },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    originalPrice: { type: Number, min: 0, default: null },
    category: { type: String, default: 'General' },
    sizes: { type: [String], default: [] }, // only used for the Fashion category
    colors: { type: [colorSchema], default: [] },

    // First photo, kept so older screens and lists keep working.
    imageUrl: { type: String, default: '' },
    imageKitFileId: { type: String, default: '' },

    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ isPinned: -1, createdAt: -1 });

const Product = mongoose.model('Product', productSchema);
export default Product;
