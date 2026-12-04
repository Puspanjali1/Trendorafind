import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import Header from '../components/Header.jsx';
import Field from '../components/Field.jsx';
import OrderModal from '../components/OrderModal.jsx';
import OrderSuccess from '../components/OrderSuccess.jsx';
import { useCart } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import { cartHeaders } from '../lib/cart.js';
import { formatINR } from '../lib/format.js';
import { variantLabel } from '../lib/orders.js';

const EMPTY_CHECKOUT = { customerName: '', mobileNumber: '', address: '', pincode: '' };

// Checkout is valid only when every field passes, so "Place all orders" stays locked until then.
function checkoutErrors(form) {
  const errors = {};
  if (form.customerName.trim().length < 2) errors.customerName = 'Enter your full name';
  if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim())) errors.mobileNumber = 'Enter a valid 10-digit mobile number';
  if (form.address.trim().length < 10) errors.address = 'Enter your full delivery address';
  if (!/^\d{6}$/.test(form.pincode.trim())) errors.pincode = 'Enter a valid 6-digit pincode';
  return errors;
}

export default function Cart() {
  const { cart, ready, refresh, setQuantity, removeItem } = useCart();
  const [ordering, setOrdering] = useState(null); // { product, quantity, size, color, lineId }
  const [placedLineId, setPlacedLineId] = useState(null);

  const [checkout, setCheckout] = useState(EMPTY_CHECKOUT);
  const [touched, setTouched] = useState({});
  const [placing, setPlacing] = useState(false);
  const [serverError, setServerError] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const errors = checkoutErrors(checkout);
  const canPlaceAll = cart.items.length > 0 && Object.keys(errors).length === 0 && !placing;

  const setField = (key) => (e) => {
    setCheckout((f) => ({ ...f, [key]: e.target.value }));
    setTouched((t) => ({ ...t, [key]: true }));
  };

  // A line is removed from the cart only after its own order is placed,
  // and only once the customer closes the confirmation.
  function closeSingleOrder() {
    if (placedLineId) removeItem(placedLineId);
    setPlacedLineId(null);
    setOrdering(null);
  }

  async function placeAllOrders(e) {
    e.preventDefault();
    setTouched({ customerName: true, mobileNumber: true, address: true, pincode: true });
    setServerError('');
    if (!canPlaceAll) return;

    setPlacing(true);
    try {
      const data = await api('/orders/from-cart', {
        method: 'POST',
        headers: cartHeaders(),
        body: {
          customerName: checkout.customerName.trim(),
          mobileNumber: checkout.mobileNumber.trim(),
          address: checkout.address.trim(),
          pincode: checkout.pincode.trim(),
        },
      });
      setPlacedOrder(data);
      setCheckout(EMPTY_CHECKOUT);
      setTouched({});
      refresh();
    } catch (err) {
      setServerError(err.message);
      toast.error(err.message);
      refresh();
    } finally {
      setPlacing(false);
    }
  }

  const showError = (key) => (touched[key] ? errors[key] : undefined);

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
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
                      <div className="flex items-center rounded-md border border-neutral-300">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => setQuantity(item.lineId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          className="p-2 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="min-w-[2.5rem] text-center text-sm font-medium">{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => setQuantity(item.lineId, item.quantity + 1)}
                          disabled={item.quantity >= 10}
                          className="p-2 text-neutral-700 hover:bg-neutral-100 disabled:opacity-40"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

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
                            product: {
                              _id: item.productId,
                              name: item.name,
                              imageUrl: item.imageUrl,
                              price: item.price,
                              sizes: item.sizes,
                              colors: item.colors,
                            },
                            quantity: item.quantity,
                            size: item.size,
                            color: item.color,
                            lineId: item.lineId,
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

            <aside className="space-y-5 lg:sticky lg:top-24 lg:h-fit">
              <div className="card p-5">
                <h2 className="text-base font-semibold text-neutral-900">Summary</h2>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-neutral-600">Items</dt>
                    <dd>{cart.count}</dd>
                  </div>
                  <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-semibold">
                    <dt>Total</dt>
                    <dd>{formatINR(cart.total)}</dd>
                  </div>
                </dl>
              </div>

              <form onSubmit={placeAllOrders} noValidate className="card space-y-4 p-5">
                <div>
                  <h2 className="text-base font-semibold text-neutral-900">Delivery details</h2>
                  <p className="mt-1 text-xs text-neutral-500">Fill these in to place all items as one order.</p>
                </div>

                <Field label="Full name" error={showError('customerName')}>
                  <input className="input" value={checkout.customerName} onChange={setField('customerName')} autoComplete="name" />
                </Field>
                <Field label="Mobile number" error={showError('mobileNumber')}>
                  <input className="input" inputMode="numeric" maxLength={10} value={checkout.mobileNumber} onChange={setField('mobileNumber')} autoComplete="tel" />
                </Field>
                <Field label="Delivery address" error={showError('address')}>
                  <textarea className="input min-h-[80px]" value={checkout.address} onChange={setField('address')} autoComplete="street-address" />
                </Field>
                <Field label="Pincode" error={showError('pincode')}>
                  <input className="input" inputMode="numeric" maxLength={6} value={checkout.pincode} onChange={setField('pincode')} autoComplete="postal-code" />
                </Field>

                {serverError && (
                  <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
                )}

                <button type="submit" className="btn-primary w-full" disabled={!canPlaceAll}>
                  {placing ? 'Placing orders…' : 'Place all orders'}
                </button>
                {!canPlaceAll && !placing && (
                  <p className="text-center text-xs text-neutral-500">Fill in all details to unlock this button.</p>
                )}
              </form>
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
    </div>
  );
}
