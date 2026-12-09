import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import QuantityStepper from './QuantityStepper.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatINR } from '../lib/format.js';

// Order Now opens the order flow. Add to cart becomes - / + once the item is in the cart.
export default function ProductCard({ product, onOrder }) {
  const { findLine, addToCart, setQuantity, removeItem } = useCart();
  const navigate = useNavigate();

  const hasOriginal = product.originalPrice && product.originalPrice > product.price;
  // Products with several colors or sizes need a choice first, so the card sends the shopper to the product page.
  // Only sizes need a choice on the shop page. Colors are chosen on the product page.
  const needsChoice = product.sizes?.length > 0;
  const defaultColor = product.colors?.[0]?.name ?? '';
  const allPhotos = product.colors?.flatMap((c) => c.images) ?? [product.imageUrl];
  const line = needsChoice ? null : findLine(product._id, defaultColor, '');

  function handleAdd() {
    if (needsChoice) {
      toast('Choose a size or color first');
      navigate(`/product/${product._id}`);
      return;
    }
    addToCart(product, { quantity: 1, color: defaultColor });
  }

  return (
    <article className="card flex flex-col overflow-hidden">
      <Link to={`/product/${product._id}`} className="flex flex-col">
        <div className="relative aspect-square overflow-hidden bg-neutral-100">
          <div className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto">
            {allPhotos.map((src, i) => (
              <img
                key={src + i}
                src={src}
                alt={`${product.name} photo ${i + 1}`}
                loading="lazy"
                className="h-full w-full flex-shrink-0 snap-center object-cover"
              />
            ))}
          </div>
          {product.discountPercent > 0 && (
            <span className="absolute left-2 top-2 rounded bg-white px-2 py-0.5 text-xs font-medium text-neutral-900 shadow-sm">
              {product.discountPercent}% off
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1.5 p-3 pb-2 sm:p-4 sm:pb-3">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium text-neutral-900 sm:min-h-[3rem] sm:text-base">{product.name}</h3>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-neutral-900">{formatINR(product.price)}</span>
            {hasOriginal && (
              <span className="text-xs text-neutral-500 line-through">{formatINR(product.originalPrice)}</span>
            )}
          </div>
        </div>
      </Link>

      <div className="mt-auto flex flex-col gap-2 p-3 pt-0 sm:p-4 sm:pt-0">
        {line ? (
          <QuantityStepper
            value={line.quantity}
            min={0}
            onChange={(q) => (q === 0 ? removeItem(line.lineId) : setQuantity(line.lineId, q))}
            className="w-full"
          />
        ) : (
          <button type="button" onClick={handleAdd} className="btn-secondary w-full !border-neutral-800">
            Add to cart
          </button>
        )}
        <button type="button" onClick={() => onOrder(product)} className="btn-primary w-full">
          Order Now
        </button>
      </div>
    </article>
  );
}
