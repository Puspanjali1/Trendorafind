import multer from 'multer';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

const imageFilter = (req, file, cb) => {
  if (IMAGE_TYPES.includes(file.mimetype)) return cb(null, true);
  return cb(new Error('Only JPG, PNG, or WEBP images are allowed'));
};

// Single image, used for carousel banners.
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES },
  fileFilter: imageFilter,
}).single('image');

// Profile photo.
export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES },
  fileFilter: imageFilter,
}).single('avatar');

// Product photos. Each color's new photos arrive in a field named img_<colorIndex>.
export const uploadProductImages = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES, files: 80 },
  fileFilter: imageFilter,
}).any();

// Short voice-search recordings (a few seconds of audio).
export const uploadAudio = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
}).single('audio');

// Background music file (MP3, WAV, OGG). The file type is checked in the controller.
export const uploadMusic = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
}).single('music');
