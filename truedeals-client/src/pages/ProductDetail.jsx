import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import Header from '../components/Header.jsx';
import OrderModal from '../components/OrderModal.jsx';
import VariantPicker from '../components/VariantPicker.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { variantError } from '../lib/variants.js';

export default function ProductDetail() {
  const { id } = useParams();
  const { findLine, addToCart, setQuantity, removeItem } = useCart();
  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [color, setColor] = useState('');
  const [size, setSize] = useState('');
  const [optionError, setOptionError] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    setProduct(null);
    setSimilar([]);
    window.scrollTo(0, 0);
    api(`/products/${id}`)
      .then((p) => {
        setProduct(p);
        // A product with one color has nothing to choose, so that color is used automatically.
        setColor(p.colors.length === 1 ? p.colors[0].name : '');
        setSize('');
        setActiveImage(0);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    api(`/products/${id}/similar`).then(setSimilar).catch(() => setSimilar([]));
  }, [id]);

  if (loading) return <Shell><p className="text-sm text-neutral-500">Loading product…</p></Shell>;
  if (error || !product) {
    return (
      <Shell>
        <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Product not found'}
        </div>
      </Shell>
    );
  }

  const effectiveColor = product.colors.length === 1 ? product.colors[0].name : color;
  const colorObj = product.colors.find((c) => c.name === effectiveColor) ?? product.colors[0];
  const images = colorObj?.images?.length ? colorObj.images : [product.imageUrl];
  const shownImage = images[Math.min(activeImage, images.length - 1)];
  const line = findLine(product._id, effectiveColor, size);
  const hasOriginal = product.originalPrice && product.originalPrice > product.price;

  function chooseColor(name) {
    setColor(name);
    setActiveImage(0);
    setOptionError('');
  }

  // Returns true when the size and color are chosen, otherwise shows what is missing.
  function optionsReady() {
    const msg = variantError(product, size, effectiveColor);
    setOptionError(msg);
    if (msg) toast.error(msg);
    return !msg;
  }

  async function handleAdd() {
    if (!optionsReady()) return;
    setBusy(true);
    await addToCart(product, { quantity: 1, size, color: effectiveColor });
    setBusy(false);
  }

  return (
    <Shell>
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900">
        <ArrowLeft size={16} /> Back to shop
      </Link>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        {/* Photos: thumbnails sit beside the main photo on desktop and below it on phones */}
        <div className="flex min-w-0 flex-col gap-3 md:flex-row">
          <div className="order-2 flex gap-2 overflow-x-auto md:order-1 md:flex-col md:overflow-visible">
            {images.map((src, i) => (
              <button
                key={src + i}
                type="button"
                onClick={() => setActiveImage(i)}
                aria-label={`Photo ${i + 1}`}
                className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-md border-2 ${
                  i === activeImage ? 'border-neutral-900' : 'border-neutral-200'
                }`}
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          <div className="order-1 min-w-0 flex-1 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 md:order-2">
            <img src={shownImage} alt={product.name} className="aspect-square w-full object-cover" />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-500">{product.category}</p>
            <h1 className="mt-1 break-words text-2xl font-semibold text-neutral-900 sm:text-3xl">{product.name}</h1>
          </div>

          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-semibold text-neutral-900">{formatINR(product.price)}</span>
            {hasOriginal && (
              <>
                <span className="text-base text-neutral-500 line-through">{formatINR(product.originalPrice)}</span>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-sm font-medium text-emerald-800">
                  {product.discountPercent}% off
                </span>
              </>
            )}
          </div>

          <div>
            <h2 className="mb-2 text-sm font-semibold text-neutral-900">Description</h2>
            <p className="whitespace-pre-line break-words text-sm leading-relaxed text-neutral-700">
              {product.description || 'No description has been added for this product yet.'}
            </p>
          </div>

          <VariantPicker
            product={product}
            size={size}
            color={effectiveColor}
            onSize={(s) => {
              setSize(s);
              setOptionError('');
            }}
            onColor={chooseColor}
            error={optionError}
          />

          {line && (
            <div className="flex flex-col gap-2 rounded-md bg-emerald-50 p-3 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between">
              <p>Already in your cart · {line.quantity} {line.quantity === 1 ? 'item' : 'items'}</p>
              <Link to="/cart" className="btn-primary w-full sm:w-auto">Checkout cart</Link>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            {line ? (
              <QuantityStepper
                value={line.quantity}
                min={0}
                onChange={(q) => (q === 0 ? removeItem(line.lineId) : setQuantity(line.lineId, q))}
                className="w-full"
              />
            ) : (
              <button type="button" className="btn-secondary w-full" onClick={handleAdd} disabled={busy}>
                {busy ? 'Adding…' : 'Add to cart'}
              </button>
            )}
            <button
              type="button"
              className="btn-primary w-full"
              onClick={() => {
                if (optionsReady()) setOrderOpen(true);
              }}
            >
              Order Now
            </button>
          </div>
        </div>
      </div>

      {similar.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-lg font-semibold text-neutral-900">Similar products</h2>
          <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            {similar.map((p) => (
              <Link
                key={p._id}
                to={`/product/${p._id}`}
                className={`card w-36 flex-shrink-0 overflow-hidden sm:w-44 ${p._id === product._id ? 'ring-2 ring-neutral-900' : ''}`}
              >
                <img src={p.imageUrl} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" />
                <div className="p-2">
                  <p className="line-clamp-2 text-xs font-medium text-neutral-900 sm:text-sm">{p.name}</p>
                  <p className="mt-1 text-xs font-semibold text-neutral-900 sm:text-sm">{formatINR(p.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {orderOpen && (
        <OrderModal
          product={product}
          initialQuantity={1}
          initialSize={size}
          initialColor={effectiveColor}
          onClose={() => setOrderOpen(false)}
        />
      )}
    </Shell>
  );
}

// Shared page frame: header plus a centred content area.
function Shell({ children }) {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">{children}</main>
    </div>
  );
}
