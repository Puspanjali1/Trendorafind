import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Header from '../components/Header.jsx';
import OrderModal from '../components/OrderModal.jsx';
import VariantPicker from '../components/VariantPicker.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { variantError } from '../lib/variants.js';

export default function ProductDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [variantMsg, setVariantMsg] = useState('');
  const [orderOpen, setOrderOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    api(`/products/${id}`)
      .then(setProduct)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const hasOriginal = product?.originalPrice && product.originalPrice > product.price;

  // Checks the chosen options before ordering or adding to the cart.
  function checkOptions() {
    const msg = variantError(product, size, color);
    setVariantMsg(msg);
    if (msg) toast.error(msg);
    return !msg;
  }

  async function handleAddToCart() {
    if (!checkOptions()) return;
    setBusy(true);
    await addToCart(product, { quantity, size, color });
    setBusy(false);
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900">
          <ArrowLeft size={16} /> Back to shop
        </Link>

        {loading && <p className="text-sm text-neutral-500">Loading product…</p>}

        {error && (
          <div role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {product && (
          <div className="grid gap-6 md:grid-cols-2 md:gap-12">
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
              <img src={product.imageUrl} alt={product.name} className="aspect-square w-full object-cover" />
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

              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-neutral-700">{product.description}</p>

              <VariantPicker
                product={product}
                size={size}
                color={color}
                onSize={(s) => {
                  setSize(s);
                  setVariantMsg('');
                }}
                onColor={(c) => {
                  setColor(c);
                  setVariantMsg('');
                }}
                error={variantMsg}
              />

              <label className="flex items-center gap-3 text-sm">
                <span className="font-medium text-neutral-800">Quantity</span>
                <select className="input !w-auto" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  className="btn-primary w-full"
                  onClick={() => {
                    if (checkOptions()) setOrderOpen(true);
                  }}
                >
                  Order Now
                </button>
                <button type="button" className="btn-secondary w-full" onClick={handleAddToCart} disabled={busy}>
                  {busy ? 'Adding…' : 'Add to cart'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {orderOpen && product && (
        <OrderModal
          product={product}
          initialQuantity={quantity}
          initialSize={size}
          initialColor={color}
          onClose={() => setOrderOpen(false)}
        />
      )}
    </div>
  );
}
