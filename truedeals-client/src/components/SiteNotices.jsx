import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const POPUP_KEY = 'trendorafind_popup_seen';

// Confetti bursting from both bottom corners for a few seconds.
function partyPoppers(duration = 4000) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '80' });
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const colors = ['#f97316', '#facc15', '#ef4444', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
  const pieces = [];

  function burst(x, angle) {
    for (let i = 0; i < 60; i++) {
      const a = angle + (Math.random() - 0.5) * 0.5;
      const speed = 7 + Math.random() * 9;
      pieces.push({
        x,
        y: canvas.height,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        size: 6 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
      });
    }
  }
  burst(0, -Math.PI / 2 + 0.6);
  burst(canvas.width, -Math.PI / 2 - 0.6);

  const started = performance.now();
  function frame(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of pieces) {
      p.vy += 0.25;
      p.vx *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
    if (now - started < duration) requestAnimationFrame(frame);
    else canvas.remove();
  }
  requestAnimationFrame(frame);
}

// Plays the music once. Browsers only allow sound after a visitor interacts with the page, so if
// playback is blocked, the music starts on the visitor's first tap, click, or key press.
function playMusicOnce(url) {
  const audio = new Audio(url);
  audio.volume = 0.6;
  audio.play().catch(() => {
    const unlock = () => audio.play().catch(() => {});
    ['pointerdown', 'keydown', 'touchstart'].forEach((event) => document.addEventListener(event, unlock, { once: true }));
  });
}

// Shows the admin's marquee line, popup, background music, and party poppers. Also records this visit.
export default function SiteNotices() {
  const [site, setSite] = useState(null);
  const [popupOpen, setPopupOpen] = useState(false);
  const startedRef = useRef(false);

  useEffect(() => {
    api('/visits', { method: 'POST' }).catch(() => {});
    api('/site')
      .then(setSite)
      .catch(() => setSite({ marquee: null, popup: null, music: null }));
  }, []);

  // Music and party poppers start once per page open.
  useEffect(() => {
    if (!site || startedRef.current) return;
    startedRef.current = true;
    if (site.music?.url) {
      playMusicOnce(site.music.url);
      if (site.music.partyPoppers) partyPoppers();
    }
  }, [site]);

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
              {popup.buttonUrl ? (
                <a
                  href={popup.buttonUrl}
                  target={/^https?:\/\//.test(popup.buttonUrl) ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  onClick={() => setPopupOpen(false)}
                  className="btn-primary block w-full text-center"
                >
                  {popup.buttonText || 'Learn more'}
                </a>
              ) : (
                <button type="button" onClick={() => setPopupOpen(false)} className="btn-primary w-full">
                  Continue shopping
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
