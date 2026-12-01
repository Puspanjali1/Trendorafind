import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const INTERVAL_MS = 7000;
const SWIPE_THRESHOLD_PX = 40;

export default function HeroCarousel({ banners }) {
  const count = banners.length;
  const [index, setIndex] = useState(0);
  const touchStartX = useRef(null);

  // Guards against an out-of-range index if banners are removed in the admin panel.
  const current = Math.min(index, count - 1);

  // Each change to `index` restarts the 7-second timer, so a manual move
  // gives the next slide a full interval.
  useEffect(() => {
    if (count < 2) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearTimeout(timer);
  }, [current, count]);

  const goTo = (i) => setIndex(((i % count) + count) % count);
  const next = () => goTo(current + 1);
  const prev = () => goTo(current - 1);

  function handleTouchStart(e) {
    touchStartX.current = e.touches[0].clientX;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX) return;
    if (dx < 0) next();
    else prev();
  }

  if (count === 0) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured offers"
      className="relative overflow-hidden rounded-xl bg-neutral-100"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {banners.map((banner, i) => (
          <div
            key={banner._id}
            className="w-full flex-shrink-0"
            aria-hidden={i !== current}
            aria-roledescription="slide"
          >
            <img
              src={banner.imageUrl}
              alt={banner.altText || 'Offer banner'}
              loading={i === 0 ? 'eager' : 'lazy'}
              draggable={false}
              className="h-48 w-full select-none object-cover sm:h-64 md:h-80 lg:h-96"
            />
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-neutral-900 shadow hover:bg-white md:flex"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-neutral-900 shadow hover:bg-white md:flex"
          >
            <ChevronRight size={20} />
          </button>

          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
            {banners.map((banner, i) => (
              <button
                key={banner._id}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === current}
                className={`h-2 rounded-full transition-all ${
                  i === current ? 'w-6 bg-neutral-900' : 'w-2 bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
