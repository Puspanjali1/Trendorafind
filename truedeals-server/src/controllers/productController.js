import Product from '../models/Product.js';
import { imagekit } from '../config/imagekit.js';

const FOLDER = '/truedeals/products';

function discountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

// Public responses leave out the ImageKit file ID, which only the admin needs.
function toPublic(p) {
  return {
    _id: p._id,
    name: p.name,
    description: p.description ?? '',
    category: p.category ?? 'General',
    price: p.price,
    originalPrice: p.originalPrice,
    discountPercent: discountPercent(p.price, p.originalPrice),
    imageUrl: p.imageUrl,
    sizes: p.sizes ?? [],
    colors: p.colors ?? [],
    isPinned: p.isPinned,
    createdAt: p.createdAt,
  };
}

async function uploadToImageKit(file) {
  const safeName = file.originalname.replace(/[^\w.-]/g, '_');
  const result = await imagekit.upload({
    file: file.buffer,
    fileName: `${Date.now()}-${safeName}`,
    folder: FOLDER,
  });
  return { url: result.url, fileId: result.fileId };
}

async function deleteFromImageKit(fileId) {
  if (!fileId) return;
  try {
    await imagekit.deleteFile(fileId);
  } catch (err) {
    console.error(`ImageKit delete failed for ${fileId}:`, err.message);
  }
}

// GET /api/products (public). Pinned products first, then newest.
export async function listPublic(req, res) {
  const products = await Product.find().sort({ isPinned: -1, createdAt: -1 }).lean();
  res.json(products.map(toPublic));
}

// GET /api/products/:id (public)
export async function getOne(req, res) {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(toPublic(product));
}

// GET /api/admin/products
export async function listAdmin(req, res) {
  const products = await Product.find().sort({ isPinned: -1, createdAt: -1 }).lean();
  res.json(products);
}

// POST /api/admin/products (multipart: fields + "image")
export async function create(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'A product image is required' });
  }

  const data = req.validated;
  const category = data.category ?? 'General';
  const image = await uploadToImageKit(req.file);

  const product = await Product.create({
    name: data.name,
    description: data.description,
    price: data.price,
    originalPrice: data.originalPrice ?? null,
    category,
    // Sizes only apply to clothing.
    sizes: category === 'Fashion' ? data.sizes ?? [] : [],
    colors: data.colors ?? [],
    imageUrl: image.url,
    imageKitFileId: image.fileId,
    isPinned: false,
  });

  res.status(201).json(product);
}

// PATCH /api/admin/products/:id (multipart; "image" is optional)
export async function update(req, res) {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const data = req.validated;
  if (data.name !== undefined) product.name = data.name;
  if (data.description !== undefined) product.description = data.description;
  if (data.price !== undefined) product.price = data.price;
  if (data.originalPrice !== undefined) product.originalPrice = data.originalPrice;
  if (data.category !== undefined) product.category = data.category;

  if (data.sizes !== undefined || data.category !== undefined) {
    const category = data.category ?? product.category;
    product.sizes = category === 'Fashion' ? data.sizes ?? product.sizes : [];
  }
  if (data.colors !== undefined) product.colors = data.colors;

  let oldFileId = null;
  if (req.file) {
    const image = await uploadToImageKit(req.file);
    oldFileId = product.imageKitFileId;
    product.imageUrl = image.url;
    product.imageKitFileId = image.fileId;
  }

  await product.save();
  if (oldFileId) await deleteFromImageKit(oldFileId);

  res.json(product);
}

// PATCH /api/admin/products/:id/pin  body: { isPinned: true|false }
export async function setPin(req, res) {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { isPinned: req.validated.isPinned },
    { new: true }
  );
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
}

// DELETE /api/admin/products/:id
// Orders keep their own snapshot of name, image, and price, so they are unaffected.
export async function remove(req, res) {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  await deleteFromImageKit(product.imageKitFileId);
  res.status(204).end();
}
