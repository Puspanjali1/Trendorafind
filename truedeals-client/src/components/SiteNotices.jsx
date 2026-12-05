import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const POPUP_KEY = 'truedeals_popup_seen';

// Shows the admin's marquee line and popup. Also records this visit on the server.
export default function SiteNotices() {
  const [site, setSite] = useState(null);
  const [popupOpen, setPopupOpen] = useState(false);

  useEffect(() => {
    api('/visits', { method: 'POST' }).catch(() => {});
    api('/site')
      .then(setSite)
      .catch(() => setSite({ marquee: null, popup: null }));
  }, []);

  // The popup shows on each visit, but not again for the same version within 24 hours.
  useEffect(() => {
    const popup = site?.popup;
    if (!popup) return;
    let seen = null;
    try {
      seen = JSON.parse(localStorage.getItem(POPUP_KEY));
    } catch {
      seen = null;
    }
    const shownRecently = seen && seen.version === popup.id && Date.now() - seen.at < DAY_MS;
    if (!shownRecently) {
      localStorage.setItem(POPUP_KEY, JSON.stringify({ version: popup.id, at: Date.now() }));
      setPopupOpen(true);
    }
  }, [site]);

  const marquee = site?.marquee;
  const popup = site?.popup;

  return (
    <>
      {marquee && (
        <div className="overflow-hidden py-2 text-white" style={{ backgroundColor: marquee.color }}>
          <div className="flex w-max animate-marquee-x whitespace-nowrap text-sm font-semibold">
            {[0, 1, 2, 3].map((k) => (
              <span key={k} className="px-8">{marquee.text}</span>
            ))}
          </div>
        </div>
      )}

      {popupOpen && popup && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-md overflow-hidden rounded-xl bg-white shadow-xl">
            <button
              type="button"
              onClick={() => setPopupOpen(false)}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 text-neutral-800 shadow hover:bg-white"
            >
              <X size={18} />
            </button>
            {popup.imageUrl && <img src={popup.imageUrl} alt="" className="max-h-72 w-full object-cover" />}
            <div className="space-y-3 p-6">
              {popup.title && <h2 className="break-words text-xl font-semibold text-neutral-900">{popup.title}</h2>}
              {popup.description && (
                <p className="whitespace-pre-line break-words text-sm leading-relaxed text-neutral-700">{popup.description}</p>
              )}
              <button type="button" onClick={() => setPopupOpen(false)} className="btn-primary w-full">
                Continue shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
