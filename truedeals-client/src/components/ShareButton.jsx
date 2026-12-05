import { useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, Share2 } from 'lucide-react';
import Modal from './Modal.jsx';
import { formatINR } from '../lib/format.js';

// Shared links go through the API server, which shows the product photo in the preview.
const SITE = import.meta.env.VITE_API_BASE_URL || window.location.origin;

export function shareLinkFor(product) {
  return `${SITE}/share/product/${product._id}`;
}

// Downloads the product photo so it can be attached when the phone's share menu supports files.
async function productPhotoFile(src) {
  try {
    const blob = await fetch(src).then((r) => {
      if (!r.ok) throw new Error('photo unavailable');
      return r.blob();
    });
    return new File([blob], 'product.jpg', { type: blob.type || 'image/jpeg' });
  } catch {
    return null;
  }
}

export default function ShareButton({ product, compact = false }) {
  const [open, setOpen] = useState(false);
  const url = shareLinkFor(product);
  const text = `${product.name} - ${formatINR(product.price)} at Truedeals`;

  // On phones this opens the system share menu, which can include the product photo.
  async function share() {
    if (!navigator.share) {
      setOpen(true);
      return;
    }
    try {
      const photo = await productPhotoFile(product.imageUrl);
      const payload = { title: product.name, text, url };
      if (photo && navigator.canShare?.({ files: [photo] })) {
        payload.files = [photo];
        payload.text = `${text}\n${url}`;
        delete payload.url;
      }
      await navigator.share(payload);
    } catch (err) {
      if (err.name !== 'AbortError') setOpen(true);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy. Select the link and copy it manually.');
    }
  }

  const options = [
    { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}` },
    { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: 'X (Twitter)', href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { label: 'Telegram', href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
    { label: 'Email', href: `mailto:?subject=${encodeURIComponent(product.name)}&body=${encodeURIComponent(`${text}\n${url}`)}` },
  ];

  return (
    <>
      <button type="button" onClick={share} className={`btn-secondary w-full ${compact ? "!px-2 !py-1.5 text-xs" : ""}`}>
        <Share2 size={compact ? 14 : 16} /> Share
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Share this product" maxWidth="max-w-md">
        <div className="space-y-4">
          <div className="flex gap-3 rounded-md bg-neutral-50 p-3">
            <img src={product.imageUrl} alt="" className="h-16 w-16 flex-shrink-0 rounded object-cover" />
            <div className="min-w-0">
              <p className="break-words text-sm font-medium text-neutral-900">{product.name}</p>
              <p className="text-sm text-neutral-600">{formatINR(product.price)}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {options.map((o) => (
              <a
                key={o.label}
                href={o.href}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary w-full text-center"
              >
                {o.label}
              </a>
            ))}
          </div>

          <div className="flex gap-2">
            <input className="input text-xs" readOnly value={url} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn-primary flex-shrink-0" onClick={copyLink}>
              <Copy size={14} /> Copy
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
