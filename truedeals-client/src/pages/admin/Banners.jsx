import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { ImagePlus, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { api } from '../../lib/api.js';

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export default function Banners() {
  const [banners, setBanners] = useState(null);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const inputRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setBanners(await api('/admin/banners'));
    } catch (err) {
      toast.error(err.message);
      setBanners([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Show a preview of the chosen file, and free the object URL when it changes.
  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function handleFile(e) {
    const chosen = e.target.files?.[0];
    setError('');
    if (!chosen) {
      setFile(null);
      return;
    }
    if (!ACCEPTED.includes(chosen.type)) {
      setError('Use a JPG, PNG, or WEBP image');
      setFile(null);
      e.target.value = '';
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setError('Image must be 5 MB or smaller');
      setFile(null);
      e.target.value = '';
      return;
    }
    setFile(chosen);
  }

  async function upload(e) {
    e.preventDefault();
    if (!file) {
      setError('Choose an image first');
      return;
    }

    const fd = new FormData();
    fd.append('image', file);

    setUploading(true);
    setError('');
    try {
      await api('/admin/banners', { method: 'POST', formData: fd });
      toast.success('Banner added to the carousel');
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function confirmDelete() {
    setDeletingBusy(true);
    try {
      await api(`/admin/banners/${deleting._id}`, { method: 'DELETE' });
      toast.success('Banner removed');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Carousel</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Images here slide automatically on the shop page, oldest first. Recommended size: 1800 × 600 px (3:1 ratio). Keep the main text and picture in the centre, because phones show only the middle part of the banner.
        </p>
      </div>

      <form onSubmit={upload} className="card space-y-4 p-5">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-neutral-800">Banner image</span>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            onChange={handleFile}
            className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:text-white hover:file:bg-neutral-800"
          />
        </label>

        {previewUrl && (
          <img src={previewUrl} alt="Preview" className="h-40 w-full max-w-md rounded-md border border-neutral-200 object-cover" />
        )}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

        <button type="submit" className="btn-primary" disabled={uploading || !file}>
          <ImagePlus size={16} />
          {uploading ? 'Uploading…' : 'Add to carousel'}
        </button>
      </form>

      {banners === null && <p className="text-sm text-neutral-500">Loading banners…</p>}

      {banners && banners.length === 0 && (
        <div className="card py-12 text-center">
          <p className="text-sm text-neutral-600">No banners yet. The carousel stays hidden until you add one.</p>
        </div>
      )}

      {banners && banners.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {banners.map((banner) => (
            <li key={banner._id} className="card overflow-hidden">
              <img src={banner.imageUrl} alt={banner.altText} className="aspect-[3/1] w-full object-cover" />
              <div className="flex items-center justify-between p-3">
                <span className="truncate text-sm text-neutral-600">{banner.altText}</span>
                <button
                  type="button"
                  className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700"
                  onClick={() => setDeleting(banner)}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Remove this banner?"
        message="It will be removed from the shop page and deleted from storage."
        confirmLabel="Remove"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
