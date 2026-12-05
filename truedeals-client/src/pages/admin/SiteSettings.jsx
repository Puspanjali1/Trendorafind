import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';
import Field from '../../components/Field.jsx';
import { api } from '../../lib/api.js';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

// Site-wide notices: the marquee line at the top of the shop, and a popup shown to visitors.
export default function SiteSettings() {
  const [loaded, setLoaded] = useState(false);
  const [marquee, setMarquee] = useState({ text: '', color: '#dc2626', enabled: false });
  const [popup, setPopup] = useState({ title: '', description: '', enabled: false, imageUrl: '' });
  const [newImage, setNewImage] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [savingMarquee, setSavingMarquee] = useState(false);
  const [savingPopup, setSavingPopup] = useState(false);

  useEffect(() => {
    api('/admin/site')
      .then((data) => {
        setMarquee(data.marquee);
        setPopup(data.popup);
        setLoaded(true);
      })
      .catch((err) => toast.error(err.message));
  }, []);

  async function saveMarquee(e) {
    e.preventDefault();
    if (marquee.enabled && !marquee.text.trim()) {
      toast.error('Write the marquee message, or switch it off');
      return;
    }
    setSavingMarquee(true);
    try {
      await api('/admin/marquee', { method: 'PATCH', body: marquee });
      toast.success('Marquee saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingMarquee(false);
    }
  }

  function chooseImage(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return toast.error('Use a JPG, PNG, or WEBP image');
    if (file.size > MAX_BYTES) return toast.error('Image must be 5 MB or smaller');
    setNewImage(file);
    setRemoveImage(false);
  }

  async function savePopup(e) {
    e.preventDefault();
    setSavingPopup(true);
    const fd = new FormData();
    fd.append('title', popup.title.trim());
    fd.append('description', popup.description.trim());
    fd.append('enabled', String(popup.enabled));
    fd.append('removeImage', String(removeImage));
    if (newImage) fd.append('image', newImage);
    try {
      await api('/admin/popup', { method: 'PUT', formData: fd });
      toast.success('Popup saved');
      setNewImage(null);
      const fresh = await api('/admin/site');
      setPopup(fresh.popup);
      setRemoveImage(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPopup(false);
    }
  }

  if (!loaded) return <p className="text-sm text-neutral-500">Loading site settings…</p>;

  const previewImage = newImage ? URL.createObjectURL(newImage) : removeImage ? '' : popup.imageUrl;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Site notices</h1>
        <p className="mt-1 text-sm text-neutral-600">Show a marquee line or a popup to visitors. Both stay hidden unless switched on.</p>
      </div>

      <form onSubmit={saveMarquee} className="card space-y-5 p-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Marquee (scrolling line at the top)</h2>
          <p className="mt-1 text-xs text-neutral-500">Example: Breaking news: Free delivery on all orders today.</p>
        </div>
        <Field label="Message">
          <input
            className="input"
            maxLength={200}
            value={marquee.text}
            onChange={(e) => setMarquee({ ...marquee, text: e.target.value })}
            placeholder="Write the headline shoppers should see"
          />
        </Field>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm text-neutral-800">
            Background color
            <input
              type="color"
              value={marquee.color}
              onChange={(e) => setMarquee({ ...marquee, color: e.target.value })}
              className="h-9 w-14 cursor-pointer rounded border border-neutral-300 p-1"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-neutral-800">
            <input
              type="checkbox"
              checked={marquee.enabled}
              onChange={(e) => setMarquee({ ...marquee, enabled: e.target.checked })}
            />
            Show marquee on the shop
          </label>
        </div>
        <div
          className="overflow-hidden rounded-md py-2 text-center text-sm font-semibold text-white"
          style={{ backgroundColor: marquee.color }}
        >
          {marquee.text || 'Preview of your marquee'}
        </div>
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingMarquee}>
          {savingMarquee ? 'Saving…' : 'Save marquee'}
        </button>
      </form>

      <form onSubmit={savePopup} className="card space-y-5 p-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Popup</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Shown when a visitor opens the shop. Visitors who already saw this version in the last 24 hours won't see it again.
          </p>
        </div>

        <Field label="Title">
          <input
            className="input"
            maxLength={120}
            value={popup.title}
            onChange={(e) => setPopup({ ...popup, title: e.target.value })}
          />
        </Field>
        <Field label="Description">
          <textarea
            className="input min-h-[96px]"
            maxLength={500}
            value={popup.description}
            onChange={(e) => setPopup({ ...popup, description: e.target.value })}
          />
        </Field>

        <div className="space-y-2">
          <p className="text-sm font-medium text-neutral-800">Image (optional)</p>
          {previewImage && (
            <div className="relative inline-block">
              <img src={previewImage} alt="Popup" className="h-40 w-full max-w-xs rounded-md border border-neutral-200 object-cover" />
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => {
                  setNewImage(null);
                  setRemoveImage(true);
                }}
                className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-neutral-800 shadow"
              >
                <X size={14} />
              </button>
            </div>
          )}
          <input
            type="file"
            accept={ACCEPTED.join(',')}
            onChange={chooseImage}
            className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:text-white hover:file:bg-neutral-800"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-neutral-800">
          <input
            type="checkbox"
            checked={popup.enabled}
            onChange={(e) => setPopup({ ...popup, enabled: e.target.checked })}
          />
          Show popup to visitors
        </label>

        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={savingPopup}>
          {savingPopup ? 'Saving…' : 'Save popup'}
        </button>
      </form>
    </div>
  );
}
