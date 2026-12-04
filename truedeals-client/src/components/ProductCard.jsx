import { Link } from 'react-router-dom';
import { formatINR } from '../lib/format.js';

// onOrder opens the order form. onAddToCart opens the size/color picker.
export default function ProductCard({ product, onOrder, onAddToCart }) {
  const hasOriginal = product.originalPrice && product.originalPrice > product.price;
  const hasOptions = product.sizes?.length > 0 || product.colors?.length > 0;

  return (
    <article className="card flex flex-col overflow-hidden">
      <Link to={`/product/${product._id}`} className="flex flex-1 flex-col">
        <div className="relative aspect-square bg-neutral-100">
          <img src={product.imageUrl} alt={product.name} loading="lazy" className="h-full w-full object-cover" />
          {product.discountPercent > 0 && (
            <span className="absolute left-2 top-2 rounded bg-white px-2 py-0.5 text-xs font-medium text-neutral-900 shadow-sm">
              {product.discountPercent}% off
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-3 pb-2 sm:p-4 sm:pb-3">
          <h3 className="line-clamp-2 text-sm font-medium text-neutral-900 sm:text-base">{product.name}</h3>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-neutral-900">{formatINR(product.price)}</span>
            {hasOriginal && (
              <span className="text-xs text-neutral-500 line-through">{formatINR(product.originalPrice)}</span>
            )}
          </div>
          {hasOptions && (
            <p className="text-xs text-neutral-500">
              {[product.sizes?.length && 'Sizes', product.colors?.length && 'Colors'].filter(Boolean).join(' · ')} available
            </p>
          )}
        </div>
      </Link>

      <div className="flex flex-col gap-2 p-3 pt-0 sm:p-4 sm:pt-0">
        <button type="button" onClick={() => onOrder(product)} className="btn-primary w-full">
          Order Now
        </button>
        <button type="button" onClick={() => onAddToCart(product)} className="btn-secondary w-full">
          Add to cart
        </button>
      </div>
    </article>
  );
}
