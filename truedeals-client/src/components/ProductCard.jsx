import { formatINR } from '../lib/format.js';

export default function ProductCard({ product, onOrder }) {
  const hasOriginal = product.originalPrice && product.originalPrice > product.price;

  return (
    <article className="card flex flex-col overflow-hidden">
      <div className="relative aspect-square bg-neutral-100">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        {product.discountPercent > 0 && (
          <span className="absolute left-2 top-2 rounded bg-white px-2 py-0.5 text-xs font-medium text-neutral-900 shadow-sm">
            {product.discountPercent}% off
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <h3 className="line-clamp-2 text-sm font-medium text-neutral-900 sm:text-base">
          {product.name}
        </h3>

        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold text-neutral-900">{formatINR(product.price)}</span>
          {hasOriginal && (
            <span className="text-xs text-neutral-500 line-through">
              {formatINR(product.originalPrice)}
            </span>
          )}
        </div>

        <button type="button" onClick={() => onOrder(product)} className="btn-primary mt-auto w-full">
          Order Now
        </button>
      </div>
    </article>
  );
}
