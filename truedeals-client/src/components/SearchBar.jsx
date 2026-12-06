import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { formatINR } from '../lib/format.js';

// Search box with live suggestions as you type.
export default function SearchBar({ value, onChange, suggestions = [] }) {
  const [focused, setFocused] = useState(false);
  const blurTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(blurTimerRef.current), []);

  const showSuggestions = focused && value.trim() && suggestions.length > 0;

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 focus-within:border-blue-500">
        <Search size={18} className="flex-shrink-0 text-neutral-500" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            blurTimerRef.current = setTimeout(() => setFocused(false), 150);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setFocused(false);
          }}
          placeholder="Search for products, brands and more"
          aria-label="Search products"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 placeholder-neutral-500 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="flex-shrink-0 text-neutral-500 hover:text-neutral-900"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showSuggestions && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg">
          {suggestions.map((p) => (
            <li key={p._id}>
              <Link
                to={`/product/${p._id}`}
                onClick={() => setFocused(false)}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-neutral-50"
              >
                <img src={p.imageUrl} alt="" className="h-10 w-10 flex-shrink-0 rounded object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-neutral-900">{p.name}</span>
                  <span className="block truncate text-xs text-neutral-500">{p.category}</span>
                </span>
                <span className="flex-shrink-0 text-sm font-medium text-neutral-900">{formatINR(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
