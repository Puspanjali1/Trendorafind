import Banner from '../models/Banner.js';
import { imagekit } from '../config/imagekit.js';

const FOLDER = '/truedeals/banners';

// GET /api/banners (public). Oldest first, so the carousel order is stable.
export async function listPublic(req, res) {
  const banners = await Banner.find().sort({ createdAt: 1 }).select('imageUrl altText').lean();
  res.json(banners);
}

// GET /api/admin/banners
export async function listAdmin(req, res) {
  const banners = await Banner.find().sort({ createdAt: -1 }).lean();
  res.json(banners);
}

// POST /api/admin/banners (multipart: "image" required, "altText" optional)
export async function create(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: 'Choose an image to upload' });
  }

  const safeName = req.file.originalname.replace(/[^\w.-]/g, '_');
  const upload = await imagekit.upload({
    file: req.file.buffer,
    fileName: `${Date.now()}-${safeName}`,
    folder: FOLDER,
  });

  const altText = String(req.body?.altText ?? '').trim().slice(0, 120) || 'Offer banner';

  const banner = await Banner.create({
    imageUrl: upload.url,
    imageKitFileId: upload.fileId,
    altText,
  });

  res.status(201).json(banner);
}

// DELETE /api/admin/banners/:id
export async function remove(req, res) {
  const banner = await Banner.findByIdAndDelete(req.params.id);
  if (!banner) {
    return res.status(404).json({ message: 'Banner not found' });
  }

  try {
    await imagekit.deleteFile(banner.imageKitFileId);
  } catch (err) {
    console.error(`ImageKit delete failed for ${banner.imageKitFileId}:`, err.message);
  }

  res.status(204).end();
}
