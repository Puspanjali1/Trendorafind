import { CATEGORY_NAV } from '../lib/categories.js';

// Icon bar. On phones it scrolls sideways with a swipe. On larger screens it sits centred.
export default function CategoryBar({ active, onSelect }) {
  return (
    <nav
      aria-label="Categories"
      className="no-scrollbar flex justify-start gap-0 overflow-x-auto md:justify-center"
    >
      {CATEGORY_NAV.map(({ label, icon: Icon }) => {
        const isActive = active === label;
        return (
          <button
            key={label}
            type="button"
            onClick={() => onSelect(label)}
            aria-pressed={isActive}
            className={`flex min-w-[72px] flex-shrink-0 flex-col items-center gap-1 px-2 pt-2 text-xs transition ${
              isActive ? 'font-semibold text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            <span className={`flex h-10 w-12 items-center justify-center rounded-lg ${isActive ? 'bg-blue-50' : ''}`}>
              <Icon size={22} strokeWidth={1.75} />
            </span>
            <span className="whitespace-nowrap">{label}</span>
            <span className={`mt-1 h-0.5 w-full rounded-full ${isActive ? 'bg-blue-600' : 'bg-transparent'}`} />
          </button>
        );
      })}
    </nav>
  );
}
