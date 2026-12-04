import { useState } from 'react';
import toast from 'react-hot-toast';
import Header from '../components/Header.jsx';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import ReturnBadge from '../components/ReturnBadge.jsx';
import OrderTimeline from '../components/OrderTimeline.jsx';
import useNow from '../hooks/useNow.js';
import { api } from '../lib/api.js';
import { formatCountdown, formatDateTime, formatINR } from '../lib/format.js';
import { orderItems, variantLabel } from '../lib/orders.js';

const EXPIRED_MESSAGE =
  'You cannot cancel this order now. The 2-hour cancellation period has expired.';

const ID_RE = /^TD-[A-F0-9]{8}$/;
const MOBILE_RE = /^[6-9]\d{9}$/;

export default function Track() {
  // The customer uses one method at a time: Order ID or mobile number.
  const [mode, setMode] = useState('orderId');
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [order, setOrder] = useState(null); // full details for one order
  const [orders, setOrders] = useState(null); // list from a mobile number lookup

  // Cancel dialog
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelMobile, setCancelMobile] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  // Return dialog
  const [returnOpen, setReturnOpen] = useState(false);
  const [returnMobile, setReturnMobile] = useState('');
  const [returnReason, setReturnReason] = useState('');
  const [returnError, setReturnError] = useState('');
  const [returning, setReturning] = useState(false);

  const now = useNow(1000);

  function switchMode(next) {
    setMode(next);
    setValue('');
    setError('');
    setOrder(null);
    setOrders(null);
  }

  async function fetchOrderById(orderId) {
    setLoading(true);
    setError('');
    try {
      const data = await api('/orders/track', { method: 'POST', body: { orderId } });
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    setError('');

    if (mode === 'orderId') {
      const orderId = value.trim().toUpperCase();
      if (!ID_RE.test(orderId)) {
        setError('Enter an Order ID like TD-1A2B3C4D');
        return;
      }
      setOrders(null);
      fetchOrderById(orderId);
      return;
    }

    const mobileNumber = value.trim();
    if (!MOBILE_RE.test(mobileNumber)) {
      setError('Enter the 10-digit mobile number used for the order');
      return;
    }

    setLoading(true);
    try {
      const data = await api('/orders/track', { method: 'POST', body: { mobileNumber } });
      setOrders(data.orders);
      setOrder(null);
    } catch (err) {
      setOrders(null);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // ----- Cancel -----
  function openCancel() {
    setCancelMobile('');
    setCancelError('');
    setCancelOpen(true);
  }

  async function confirmCancel(e) {
    e.preventDefault();
    if (!MOBILE_RE.test(cancelMobile.trim())) {
      setCancelError('Enter the mobile number used for this order');
      return;
    }

    setCancelling(true);
    setCancelError('');
    try {
      const data = await api(`/orders/${order.orderId}/cancel`, {
        method: 'POST',
        body: { mobileNumber: cancelMobile.trim() },
      });
      toast.success(data.message);
      setCancelOpen(false);
      await fetchOrderById(order.orderId);
    } catch (err) {
      setCancelError(err.message);
    } finally {
      setCancelling(false);
    }
  }

  // ----- Return -----
  function openReturn() {
    setReturnMobile('');
    setReturnReason('');
    setReturnError('');
    setReturnOpen(true);
  }

  async function confirmReturn(e) {
    e.preventDefault();
    if (!MOBILE_RE.test(returnMobile.trim())) {
      setReturnError('Enter the mobile number used for this order');
      return;
    }

    setReturning(true);
    setReturnError('');
    try {
      const data = await api(`/orders/${order.orderId}/return`, {
        method: 'POST',
        body: { mobileNumber: returnMobile.trim(), reason: returnReason.trim() || undefined },
      });
      toast.success(data.message);
      setReturnOpen(false);
      await fetchOrderById(order.orderId);
    } catch (err) {
      setReturnError(err.message);
    } finally {
      setReturning(false);
    }
  }

  // Cancel: only while Ordered, and only while the 2-hour countdown on this device is still running.
  const cancelMsLeft = order ? new Date(order.cancelDeadline).getTime() - now : 0;
  const canCancel = Boolean(order?.canCancel) && cancelMsLeft > 0;
  const showExpired = order?.status === 'Ordered' && !canCancel;

  // Return: only for delivered orders inside the 24-hour window, with no return yet.
  const returnMsLeft = order?.returnDeadline ? new Date(order.returnDeadline).getTime() - now : 0;
  const canReturn = Boolean(order?.canReturn) && returnMsLeft > 0;

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-2xl px-4 py-8 sm:py-10">
        <h1 className="text-2xl font-semibold text-neutral-900">Track your order</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Search with either your Order ID or the mobile number you used when ordering.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-lg bg-neutral-100 p-1" role="tablist">
          {[
            { key: 'orderId', label: 'Order ID' },
            { key: 'mobile', label: 'Mobile number' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={mode === tab.key}
              onClick={() => switchMode(tab.key)}
              className={`rounded-md py-2 text-sm font-medium transition ${
                mode === tab.key ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} noValidate className="card mt-4 space-y-4 p-5">
          {mode === 'orderId' ? (
            <Field label="Order ID" error={error && mode === 'orderId' ? error : undefined}>
              <input
                className="input font-mono uppercase"
                placeholder="TD-1A2B3C4D"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoComplete="off"
              />
            </Field>
          ) : (
            <Field label="Mobile number" error={error && mode === 'mobile' ? error : undefined}>
              <input
                className="input"
                inputMode="numeric"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoComplete="tel"
              />
            </Field>
          )}
          <button type="submit" className="btn-primary w-full" disabled={loading}>
            {loading ? 'Searching…' : 'Find order'}
          </button>
        </form>

        {/* Mobile lookup: list of orders */}
        {orders && !order && (
          <section className="mt-6 space-y-3">
            <p className="text-sm text-neutral-600">Select an order to see its full details.</p>
            <ul className="space-y-3">
              {orders.map((o) => (
                <li key={o.orderId}>
                  <button
                    type="button"
                    onClick={() => fetchOrderById(o.orderId)}
                    className="card flex w-full items-center gap-4 p-3 text-left transition hover:shadow-md"
                  >
                    <img src={o.productImage} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-neutral-900">{o.productName}</p>
                      <p className="font-mono text-xs text-neutral-500">{o.orderId}</p>
                      <p className="text-xs text-neutral-500">{formatDateTime(o.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={o.status} />
                      <span className="text-sm font-medium">{formatINR(o.totalPrice)}</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Order ID lookup: full details */}
        {order && (
          <section className="card mt-6 space-y-6 p-5" aria-live="polite">
            {orders && (
              <button type="button" className="text-sm text-neutral-600 hover:text-neutral-900" onClick={() => setOrder(null)}>
                ← Back to my orders
              </button>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-neutral-500">Order ID</p>
                <p className="font-mono text-lg font-semibold">{order.orderId}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={order.status} />
                <button
                  type="button"
                  className="btn-secondary !py-1.5 text-xs"
                  onClick={() => fetchOrderById(order.orderId)}
                  disabled={loading}
                >
                  Refresh
                </button>
              </div>
            </div>

            <OrderTimeline status={order.status} />

            <div className="space-y-3">
              {orderItems(order).map((item, idx) => (
                <div key={idx} className="flex gap-4 rounded-md border border-neutral-200 p-3">
                  <img src={item.productImage} alt={item.productName} className="h-20 w-20 flex-shrink-0 rounded object-cover" />
                  <div className="min-w-0 space-y-1">
                    <p className="break-words font-medium text-neutral-900">{item.productName}</p>
                    {variantLabel(item) && <p className="text-sm text-neutral-600">{variantLabel(item)}</p>}
                    <p className="text-sm text-neutral-600">
                      Quantity: {item.quantity} × {formatINR(item.priceAtPurchase)}
                    </p>
                  </div>
                </div>
              ))}
              <p className="text-sm font-semibold text-neutral-900">Total: {formatINR(order.totalPrice)}</p>
            </div>

            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-neutral-500">Customer name</dt>
                <dd className="font-medium">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Order date</dt>
                <dd className="font-medium">{formatDateTime(order.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-neutral-500">Delivery address</dt>
                <dd className="font-medium">{order.address}{order.pincode ? ` — ${order.pincode}` : ''}</dd>
              </div>
              {order.confirmedAt && order.status !== 'Cancelled' && (
                <div>
                  <dt className="text-neutral-500">Confirmed on</dt>
                  <dd className="font-medium">{formatDateTime(order.confirmedAt)}</dd>
                </div>
              )}
              {order.deliveredAt && (
                <div>
                  <dt className="text-neutral-500">Delivered on</dt>
                  <dd className="font-medium">{formatDateTime(order.deliveredAt)}</dd>
                </div>
              )}
              {order.status === 'Cancelled' && (
                <div>
                  <dt className="text-neutral-500">Cancelled on</dt>
                  <dd className="font-medium">{formatDateTime(order.cancelledAt)}</dd>
                </div>
              )}
            </dl>

            {/* Cancel: while the order is still Ordered */}
            {order.status === 'Ordered' && (
              <div className="border-t border-neutral-200 pt-5">
                {canCancel ? (
                  <div className="space-y-3">
                    <p className="text-sm text-neutral-600">
                      You can cancel this order for the next {formatCountdown(cancelMsLeft)}.
                    </p>
                    <button type="button" className="btn-danger w-full sm:w-auto" onClick={openCancel}>
                      Cancel order
                    </button>
                  </div>
                ) : (
                  showExpired && (
                    <div className="space-y-3">
                      <p className="text-sm text-neutral-600">{EXPIRED_MESSAGE}</p>
                      <button type="button" className="btn-danger w-full sm:w-auto" disabled>
                        Cancel order
                      </button>
                    </div>
                  )
                )}
              </div>
            )}

            {/* Return: after delivery, within 24 hours. The button disappears once the window closes. */}
            {order.returnRequest && (
              <div className="space-y-2 border-t border-neutral-200 pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-neutral-600">Return status:</span>
                  <ReturnBadge status={order.returnRequest.status} />
                </div>
                {order.returnRequest.reason && (
                  <p className="text-sm text-neutral-600">Reason: {order.returnRequest.reason}</p>
                )}
              </div>
            )}

            {canReturn && (
              <div className="space-y-3 border-t border-neutral-200 pt-5">
                <p className="text-sm text-neutral-600">
                  You can return this item for the next {formatCountdown(returnMsLeft)}.
                </p>
                <button type="button" className="btn-secondary w-full sm:w-auto" onClick={openReturn}>
                  Return order
                </button>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Cancel dialog */}
      <Modal open={cancelOpen} onClose={() => setCancelOpen(false)} title="Cancel this order?" maxWidth="max-w-md">
        <form onSubmit={confirmCancel} noValidate className="space-y-4">
          <p className="text-sm text-neutral-700">
            To confirm, enter the mobile number used for order <span className="font-mono">{order?.orderId}</span>.
            This cannot be undone.
          </p>
          <Field label="Mobile number" error={cancelError}>
            <input
              className="input"
              inputMode="numeric"
              maxLength={10}
              value={cancelMobile}
              onChange={(e) => {
                setCancelMobile(e.target.value);
                setCancelError('');
              }}
            />
          </Field>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setCancelOpen(false)} disabled={cancelling}>
              Keep order
            </button>
            <button type="submit" className="btn-danger" disabled={cancelling}>
              {cancelling ? 'Cancelling…' : 'Yes, cancel order'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Return dialog */}
      <Modal open={returnOpen} onClose={() => setReturnOpen(false)} title="Return this order?" maxWidth="max-w-md">
        <form onSubmit={confirmReturn} noValidate className="space-y-4">
          <p className="text-sm text-neutral-700">
            Enter the mobile number used for order <span className="font-mono">{order?.orderId}</span> and,
            if you like, tell us why you're returning it. Returns are accepted within 24 hours of delivery.
          </p>
          <Field label="Mobile number" error={returnError}>
            <input
              className="input"
              inputMode="numeric"
              maxLength={10}
              value={returnMobile}
              onChange={(e) => {
                setReturnMobile(e.target.value);
                setReturnError('');
              }}
            />
          </Field>
          <Field label="Reason (optional)">
            <textarea
              className="input min-h-[88px]"
              maxLength={500}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            />
          </Field>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setReturnOpen(false)} disabled={returning}>
              Keep order
            </button>
            <button type="submit" className="btn-primary" disabled={returning}>
              {returning ? 'Submitting…' : 'Request return'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
