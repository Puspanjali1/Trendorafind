import { Minus, Plus } from 'lucide-react';

// The "- 1 +" control that replaces the Add to cart button once an item is in the cart.
export default function QuantityStepper({ value, onChange, min = 1, max = 10, className = '' }) {
  return (
    <div className={`flex items-center justify-between rounded-md border border-neutral-900 bg-white ${className}`}>
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="flex flex-1 items-center justify-center py-2 text-neutral-900 hover:bg-neutral-100 disabled:opacity-40"
      >
        <Minus size={16} />
      </button>
      <span className="min-w-[2.5rem] text-center text-sm font-semibold text-neutral-900">{value}</span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="flex flex-1 items-center justify-center py-2 text-neutral-900 hover:bg-neutral-100 disabled:opacity-40"
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
