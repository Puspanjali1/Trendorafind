import mongoose from 'mongoose';

const colorSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 30 },
    hex: { type: String, default: '#000000' },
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
    imageUrl: { type: String, required: true },
    imageKitFileId: { type: String, required: true },
    isPinned: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ isPinned: -1, createdAt: -1 });

const Product = mongoose.model('Product', productSchema);
export default Product;
