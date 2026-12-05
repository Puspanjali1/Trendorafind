import Product from '../models/Product.js';
import { imagekit } from '../config/imagekit.js';
import { normalizedColors } from '../utils/variants.js';
import { MAX_COLOR_IMAGES } from '../utils/constants.js';

const FOLDER = '/truedeals/products';

function discountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

// Public shape: colors with photo URLs only, no ImageKit file IDs.
function toPublic(p) {
  const colors = normalizedColors(p);
  return {
    _id: p._id,
    name: p.name,
    description: p.description ?? '',
    category: p.category ?? 'General',
    price: p.price,
    originalPrice: p.originalPrice,
    discountPercent: discountPercent(p.price, p.originalPrice),
    imageUrl: colors[0]?.images[0] ?? p.imageUrl ?? '',
    colors,
    sizes: p.sizes ?? [],
    isPinned: p.isPinned,
    createdAt: p.createdAt,
  };
}

// Admin shape: keeps file IDs so photos can be replaced or removed later.
function toAdmin(p) {
  const colors = p.colors?.length
    ? p.colors
    : p.imageUrl
      ? [{ name: 'Standard', hex: '#000000', images: [{ url: p.imageUrl, fileId: p.imageKitFileId }] }]
      : [];
  return { ...p, colors };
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

// Builds the stored colors from the form: kept photos plus newly uploaded ones.
// Each color needs at least one photo and may have at most MAX_COLOR_IMAGES.
async function buildColors(colorsMeta, files) {
  const colors = [];
  for (let i = 0; i < colorsMeta.length; i++) {
    const meta = colorsMeta[i];
    const newFiles = files.filter((f) => f.fieldname === `img_${i}`);
    const total = meta.keep.length + newFiles.length;

    if (total === 0) {
      return { error: `Add at least one photo for "${meta.name}"` };
    }
    if (total > MAX_COLOR_IMAGES) {
      return { error: `"${meta.name}" can have up to ${MAX_COLOR_IMAGES} photos` };
    }

    const images = [...meta.keep];
    for (const file of newFiles) {
      images.push(await uploadToImageKit(file));
    }
    colors.push({ name: meta.name, hex: meta.hex, images });
  }
  return { colors };
}

// GET /api/products (public). Pinned products first, then newest.
export async function listPublic(req, res) {
  const products = await Product.find().sort({ isPinned: -1, createdAt: -1 }).lean();
  res.json(products.map(toPublic));
}

// GET /api/products/:id (public). Includes description, colors, and photos.
export async function getOne(req, res) {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(toPublic(product));
}

// GET /api/products/:id/similar (public). Same category first, then others, up to 6.
export async function similar(req, res) {
  const product = await Product.findById(req.params.id).lean();
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  let list = await Product.find({ _id: { $ne: product._id }, category: product.category })
    .sort({ isPinned: -1, createdAt: -1 })
    .limit(6)
    .lean();

  if (list.length < 6) {
    const excluded = [product._id, ...list.map((p) => p._id)];
    const others = await Product.find({ _id: { $nin: excluded } })
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(6 - list.length)
      .lean();
    list = [...list, ...others];
  }

  res.json(list.map(toPublic));
}

// GET /api/admin/products
export async function listAdmin(req, res) {
  const products = await Product.find().sort({ isPinned: -1, createdAt: -1 }).lean();
  res.json(products.map(toAdmin));
}

// POST /api/admin/products (multipart: fields, "colors" JSON, and img_<index> photo fields)
export async function create(req, res) {
  const data = req.validated;
  const colorsMeta = data.colors ?? [];
  if (colorsMeta.length === 0) {
    return res.status(400).json({ message: 'Add at least one color with photos' });
  }

  const built = await buildColors(colorsMeta, req.files ?? []);
  if (built.error) {
    return res.status(400).json({ message: built.error });
  }

  const category = data.category ?? 'General';
  const first = built.colors[0].images[0];

  const product = await Product.create({
    name: data.name,
    description: data.description,
    price: data.price,
    originalPrice: data.originalPrice ?? null,
    category,
    // Sizes only apply to clothing.
    sizes: category === 'Fashion' ? data.sizes ?? [] : [],
    colors: built.colors,
    imageUrl: first.url,
    imageKitFileId: first.fileId,
    isPinned: false,
  });

  res.status(201).json(product);
}

// PATCH /api/admin/products/:id (multipart; photos and colors are optional)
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

  const previousFileIds = toAdmin(product.toObject()).colors.flatMap((c) =>
    c.images.map((img) => img.fileId)
  );

  if (data.colors !== undefined) {
    if (data.colors.length === 0) {
      return res.status(400).json({ message: 'Keep at least one color' });
    }
    const built = await buildColors(data.colors, req.files ?? []);
    if (built.error) {
      return res.status(400).json({ message: built.error });
    }
    product.colors = built.colors;
    product.imageUrl = built.colors[0].images[0].url;
    product.imageKitFileId = built.colors[0].images[0].fileId;
  }

  await product.save();

  // Remove photos from ImageKit that the admin dropped.
  const keptFileIds = new Set(
    toAdmin(product.toObject()).colors.flatMap((c) => c.images.map((img) => img.fileId))
  );
  for (const fileId of previousFileIds) {
    if (!keptFileIds.has(fileId)) await deleteFromImageKit(fileId);
  }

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
  const fileIds = toAdmin(product.toObject()).colors.flatMap((c) => c.images.map((img) => img.fileId));
  for (const fileId of fileIds) {
    await deleteFromImageKit(fileId);
  }
  res.status(204).end();
}
