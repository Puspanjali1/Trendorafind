import morgan from 'morgan';
import SiteSettings from '../models/SiteSettings.js';
import DailyVisit from '../models/DailyVisit.js';
import { imagekit } from '../config/imagekit.js';

const POPUP_FOLDER = '/trendorafind/popups';
const MUSIC_FOLDER = '/trendorafind/music';

// Today's date in India time, as YYYY-MM-DD. Visitor counts reset at midnight India time.
export function todayKey() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

async function getSettings() {
  return SiteSettings.findOneAndUpdate(
    { key: 'main' },
    { $setOnInsert: { key: 'main' } },
    { upsert: true, new: true }
  );
}

// Saves a visit from this IP for today. A second visit from the same IP does nothing.
function recordIp(ip) {
  const day = todayKey();
  DailyVisit.updateOne({ day, ip }, { $setOnInsert: { day, ip } }, { upsert: true }).catch((err) => {
    // 11000 means the IP was already recorded today, which is expected.
    if (err.code !== 11000) console.error('Visit record failed:', err.message);
  });
}

// morgan reads the client's IP for each visit request and passes it to recordIp.
export const visitLogger = morgan((tokens, req) => req.ip, {
  stream: { write: (line) => recordIp(line.trim()) },
});

// POST /api/visits (public). Called once when the shop opens.
export function recordVisit(req, res) {
  res.status(204).end();
}

// GET /api/admin/visits
export async function todayVisits(req, res) {
  const day = todayKey();
  const count = await DailyVisit.countDocuments({ day });
  res.json({ today: count, day });
}

// What customers see: the marquee and popup, only when an admin has switched them on.
function publicView(s) {
  const marquee = s.marquee.enabled && s.marquee.text ? { text: s.marquee.text, color: s.marquee.color } : null;
  const hasPopupContent = s.popup.title || s.popup.description || s.popup.imageUrl;
  const popup =
    s.popup.enabled && hasPopupContent
      ? {
          // The id changes whenever the popup is edited, so visitors see the new version once.
          id: String(s.popup.updatedAt ? s.popup.updatedAt.getTime() : 0),
          title: s.popup.title,
          description: s.popup.description,
          imageUrl: s.popup.imageUrl,
          buttonText: s.popup.buttonText,
          buttonUrl: s.popup.buttonUrl,
        }
      : null;
  const music = s.music.url ? { url: s.music.url, partyPoppers: s.music.partyPoppers } : null;
  return { marquee, popup, music };
}

// GET /api/site (public)
export async function publicSite(req, res) {
  res.json(publicView(await getSettings()));
}

// GET /api/admin/site
export async function adminSite(req, res) {
  const s = await getSettings();
  res.json({
    marquee: { text: s.marquee.text, color: s.marquee.color, enabled: s.marquee.enabled },
    popup: {
      enabled: s.popup.enabled,
      title: s.popup.title,
      description: s.popup.description,
      imageUrl: s.popup.imageUrl,
      buttonText: s.popup.buttonText,
      buttonUrl: s.popup.buttonUrl,
    },
    music: { url: s.music.url, partyPoppers: s.music.partyPoppers },
  });
}

// PATCH /api/admin/marquee  body: { text, color, enabled }
export async function updateMarquee(req, res) {
  const s = await getSettings();
  const { text, color, enabled } = req.validated;
  s.marquee.text = text;
  s.marquee.color = color;
  s.marquee.enabled = enabled;
  await s.save();
  res.json({ message: 'Marquee saved' });
}

// PUT /api/admin/popup  (multipart: title, description, enabled, removeImage, optional "image")
export async function updatePopup(req, res) {
  const s = await getSettings();
  const { title, description, enabled, removeImage, buttonText, buttonUrl } = req.validated;

  if (enabled && !title && !description && !s.popup.imageUrl && !req.file) {
    return res.status(400).json({ message: 'Add a title, a description, or an image before turning the popup on' });
  }

  if (req.file) {
    const upload = await imagekit.upload({
      file: req.file.buffer,
      fileName: `popup-${Date.now()}.jpg`,
      folder: POPUP_FOLDER,
    });
    if (s.popup.imageFileId) {
      await imagekit.deleteFile(s.popup.imageFileId).catch(() => {});
    }
    s.popup.imageUrl = upload.url;
    s.popup.imageFileId = upload.fileId;
  } else if (removeImage && s.popup.imageFileId) {
    await imagekit.deleteFile(s.popup.imageFileId).catch(() => {});
    s.popup.imageUrl = '';
    s.popup.imageFileId = '';
  }

  s.popup.title = title;
  s.popup.description = description;
  s.popup.buttonText = buttonText;
  s.popup.buttonUrl = buttonUrl;
  s.popup.enabled = enabled;
  s.popup.updatedAt = new Date();
  await s.save();
  res.json({ message: 'Popup saved' });
}

// PUT /api/admin/music  (multipart: optional "music" file, and partyPoppers)
export async function updateMusic(req, res) {
  const s = await getSettings();
  const { partyPoppers } = req.validated;

  if (req.file) {
    if (!req.file.mimetype.startsWith('audio/')) {
      return res.status(400).json({ message: 'Only audio files (MP3, WAV, OGG) can be uploaded' });
    }
    const upload = await imagekit.upload({
      file: req.file.buffer,
      fileName: `music-${Date.now()}-${req.file.originalname.replace(/[^\w.-]/g, '_')}`,
      folder: MUSIC_FOLDER,
    });
    if (s.music.fileId) await imagekit.deleteFile(s.music.fileId).catch(() => {});
    s.music.url = upload.url;
    s.music.fileId = upload.fileId;
  } else if (!s.music.url) {
    return res.status(400).json({ message: 'Choose a music file to upload' });
  }

  s.music.partyPoppers = partyPoppers;
  s.music.updatedAt = new Date();
  await s.save();
  res.json({ message: 'Music saved' });
}

// DELETE /api/admin/music  (removes the file and turns off the party poppers)
export async function deleteMusic(req, res) {
  const s = await getSettings();
  if (s.music.fileId) await imagekit.deleteFile(s.music.fileId).catch(() => {});
  s.music.url = '';
  s.music.fileId = '';
  s.music.partyPoppers = false;
  s.music.updatedAt = null;
  await s.save();
  res.json({ message: 'Music removed' });
}
