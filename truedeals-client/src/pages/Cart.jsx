import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShoppingBag, Trash2 } from 'lucide-react';
import Header from '../components/Header.jsx';
import OrderModal from '../components/OrderModal.jsx';
import OrderSuccess from '../components/OrderSuccess.jsx';
import QuantityStepper from '../components/QuantityStepper.jsx';
import AuthRequiredModal from '../components/AuthRequiredModal.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { cartHeaders } from '../lib/cart.js';
import { formatINR } from '../lib/format.js';
import { variantLabel } from '../lib/orders.js';
import { currentReferral, currentSellerSlug, shopPath } from '../lib/referral.js';

export default function Cart() {
  const { cart, ready, refresh, setQuantity, removeItem } = useCart();
  const { customer } = useAuth();
  const [ordering, setOrdering] = useState(null);
  const [placedLineId, setPlacedLineId] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [promoInput, setPromoInput] = useState('');
  const [applyingPromo, setApplyingPromo] = useState(false);

  // Single item orders remove that line from the cart after the order is placed.
  function closeSingleOrder() {
    if (placedLineId) removeItem(placedLineId);
    setPlacedLineId(null);
    setOrdering(null);
  }

  async function applyPromo(e) {
    e.preventDefault();
    const code = promoInput.trim();
    if (!code) return;
    setApplyingPromo(true);
    try {
      await api('/cart/promo', { method: 'POST', headers: cartHeaders(), body: { code } });
      setPromoInput('');
      toast.success('Promo code applied');
      refresh();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setApplyingPromo(false);
    }
  }

  async function removePromo() {
    try {
      await api('/cart/promo', { method: 'DELETE', headers: cartHeaders() });
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function placeAllOrders() {
    if (!customer) return setAuthOpen(true);
    if (!customer.profileComplete) return toast.error('Add your delivery address and pincode in your profile first');
    setPlacing(true);
    try {
      const data = await api('/orders/from-cart', {
        method: 'POST',
        headers: cartHeaders(),
        body: { referralSlug: currentSellerSlug() },
      });
      setPlacedOrder(data);
      refresh();
    } catch (err) {
      toast.error(err.message);
      refresh();
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <Link to={shopPath('/')} className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900">
          ← Back to homepage
        </Link>
        <h1 className="text-2xl font-semibold text-neutral-900">Your cart</h1>

        {!ready && <p className="mt-6 text-sm text-neutral-500">Loading cart…</p>}

        {placedOrder && (
          <section className="card mt-6 p-5 sm:p-6" aria-live="polite">
            <h2 className="mb-4 text-center text-base font-semibold text-neutral-900">Your order is placed</h2>
            <OrderSuccess
              orderId={placedOrder.orderId}
              totalPrice={placedOrder.totalPrice}
              itemCount={placedOrder.itemCount}
              onClose={() => setPlacedOrder(null)}
              closeLabel="Close"
            />
          </section>
        )}

        {ready && cart.items.length === 0 && !placedOrder && (
          <div className="card mt-6 flex flex-col items-center gap-4 py-16 text-center">
            <ShoppingBag size={40} className="text-neutral-400" />
            <p className="text-sm text-neutral-600">Your cart is empty.</p>
            <Link to="/" className="btn-primary">Continue shopping</Link>
          </div>
        )}

        {ready && cart.items.length > 0 && (
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <ul className="space-y-4 lg:col-span-2">
              {cart.items.map((item) => (
                <li key={item.lineId} className="card flex gap-3 p-3 sm:gap-4 sm:p-4">
                  <Link to={`/product/${item.productId}`} className="flex-shrink-0">
                    <img src={item.imageUrl} alt={item.name} className="h-20 w-20 rounded-md object-cover sm:h-28 sm:w-28" />
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <Link to={`/product/${item.productId}`} className="line-clamp-2 break-words font-medium text-neutral-900 hover:underline">
                      {item.name}
                    </Link>
                    {variantLabel(item) && <p className="text-sm text-neutral-600">{variantLabel(item)}</p>}
                    <p className="text-sm text-neutral-600">{formatINR(item.price)} each</p>

                    <div className="flex flex-wrap items-center gap-3">
                      <QuantityStepper
                        value={item.quantity}
                        min={1}
                        onChange={(q) => setQuantity(item.lineId, q)}
                        className="w-32"
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(item.lineId)}
                        className="inline-flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-semibold text-neutral-900">{formatINR(item.lineTotal)}</span>
                      <button
                        type="button"
                        className="btn-secondary !py-1.5 text-xs"
                        onClick={() =>
                          setOrdering({
                            lineId: item.lineId,
                            quantity: item.quantity,
                            size: item.size,
                            color: item.color,
                            product: {
                              _id: item.productId,
                              name: item.name,
                              imageUrl: item.imageUrl,
                              price: item.price,
                              sizes: item.sizes,
                              colors: item.colors,
                            },
                          })
                        }
                      >
                        Order this item only
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
              <div className="card p-5">
                <h2 className="text-base font-semibold text-neutral-900">Promo code</h2>
                {cart.promo ? (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                    <span>
                      <span className="font-mono font-semibold">{cart.promo.code}</span> applied · you save {formatINR(cart.discount)}
                    </span>
                    <button type="button" onClick={removePromo} className="flex-shrink-0 text-xs font-medium underline">
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={applyPromo} className="mt-3 flex gap-2">
                    <input
                      className="input uppercase"
                      placeholder="Enter promo code"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      autoComplete="off"
                    />
                    <button type="submit" className="btn-secondary flex-shrink-0" disabled={applyingPromo || !promoInput.trim()}>
                      {applyingPromo ? 'Checking…' : 'Apply'}
                    </button>
                  </form>
                )}
              </div>

              <div className="card p-5">
                <h2 className="text-base font-semibold text-neutral-900">Payment summary</h2>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Items</dt>
                    <dd>{cart.count}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Subtotal</dt>
                    <dd>{formatINR(cart.total)}</dd>
                  </div>
                  {cart.discount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <dt>Promo discount</dt>
                      <dd>− {formatINR(cart.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Delivery</dt>
                    <dd className="font-medium text-emerald-700">FREE</dd>
                  </div>
                  <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold">
                    <dt>Total payable</dt>
                    <dd>{formatINR(cart.payable ?? cart.total)}</dd>
                  </div>
                </dl>

                {customer && customer.profileComplete && (
                  <div className="mt-4 rounded-md bg-neutral-50 p-3 text-xs text-neutral-700">
                    <p className="font-medium text-neutral-900">Delivering to</p>
                    <p className="mt-1">{customer.name} · {customer.mobileNumber}</p>
                    <p>{customer.address}, {customer.pincode}</p>
                  </div>
                )}

                {customer && !customer.profileComplete && (
                  <p className="mt-4 rounded-md bg-amber-50 p-3 text-xs text-amber-900">
                    Add your delivery address and pincode in{' '}
                    <Link to="/account" className="font-medium underline">your profile</Link> to place orders.
                  </p>
                )}

                <button type="button" className="btn-primary mt-5 w-full" onClick={placeAllOrders} disabled={placing}>
                  {!customer ? 'Log in to place order' : placing ? 'Placing order…' : 'Place all orders'}
                </button>
              </div>
            </aside>
          </div>
        )}
      </main>

      {ordering && (
        <OrderModal
          product={ordering.product}
          initialQuantity={ordering.quantity}
          initialSize={ordering.size}
          initialColor={ordering.color}
          onPlaced={() => setPlacedLineId(ordering.lineId)}
          onClose={closeSingleOrder}
        />
      )}

      <AuthRequiredModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        nextPath="/cart"
        message="Log in or sign up to place your order. Your cart is saved."
      />
    </div>
  );
}
