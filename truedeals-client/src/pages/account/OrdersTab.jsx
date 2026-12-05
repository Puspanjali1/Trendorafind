import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../components/Modal.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import ReturnBadge from '../../components/ReturnBadge.jsx';
import OrderTimeline from '../../components/OrderTimeline.jsx';
import useNow from '../../hooks/useNow.js';
import { api } from '../../lib/api.js';
import { formatCountdown, formatDateTime, formatINR } from '../../lib/format.js';
import { orderItems, variantLabel } from '../../lib/orders.js';

// Customers can cancel within 2 hours of ordering, and return within 24 hours of delivery.
export default function OrdersTab() {
  const [orders, setOrders] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const now = useNow(1000);

  const load = useCallback(async () => {
    try {
      setOrders(await api('/account/orders'));
    } catch (err) {
      toast.error(err.message);
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmCancel() {
    setBusy(true);
    try {
      const data = await api(`/account/orders/${cancelTarget.orderId}/cancel`, { method: 'POST' });
      toast.success(data.message);
      setCancelTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
      setCancelTarget(null);
    } finally {
      setBusy(false);
    }
  }

  async function confirmReturn() {
    setBusy(true);
    try {
      const data = await api(`/account/orders/${returnTarget.orderId}/return`, {
        method: 'POST',
        body: { reason: reason.trim() || undefined },
      });
      toast.success(data.message);
      setReturnTarget(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (orders === null) return <p className="text-sm text-neutral-500">Loading your orders…</p>;

  if (orders.length === 0) {
    return (
      <div className="card py-16 text-center">
        <p className="text-sm text-neutral-600">You haven't placed any orders yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => {
        const cancelLeft = new Date(order.cancelDeadline).getTime() - now;
        const returnLeft = order.returnDeadline ? new Date(order.returnDeadline).getTime() - now : 0;
        const canCancel = order.canCancel && cancelLeft > 0;
        const canReturn = order.canReturn && returnLeft > 0;

        return (
          <article key={order.orderId} className="card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-mono text-sm font-semibold text-neutral-900">{order.orderId}</p>
                <p className="text-xs text-neutral-500">Placed {formatDateTime(order.createdAt)}</p>
              </div>
              <StatusBadge status={order.status} />
            </div>

            {order.status !== 'Cancelled' && <OrderTimeline status={order.status} />}

            <div className="space-y-3">
              {orderItems(order).map((item, i) => (
                <div key={i} className="flex gap-3">
                  <img src={item.productImage} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
                  <div className="min-w-0 text-sm">
                    <p className="break-words font-medium text-neutral-900">{item.productName}</p>
                    {variantLabel(item) && <p className="text-neutral-600">{variantLabel(item)}</p>}
                    <p className="text-neutral-600">
                      {item.quantity} × {formatINR(item.priceAtPurchase)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-neutral-200 pt-3">
              <span className="text-sm text-neutral-600">Total</span>
              <span className="font-semibold text-neutral-900">{formatINR(order.totalPrice)}</span>
            </div>

            {order.returnRequest && (
              <div className="rounded-md bg-neutral-50 p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-neutral-600">Return:</span>
                  <ReturnBadge status={order.returnRequest.status} />
                </div>
                {order.returnRequest.reason && <p className="mt-2 text-neutral-700">Reason: {order.returnRequest.reason}</p>}
              </div>
            )}

            {canCancel && (
              <div className="flex flex-col gap-2 rounded-md bg-amber-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-amber-900">Cancel within {formatCountdown(cancelLeft)}</p>
                <button type="button" className="btn-danger w-full sm:w-auto" onClick={() => setCancelTarget(order)}>
                  Cancel order
                </button>
              </div>
            )}

            {canReturn && (
              <div className="flex flex-col gap-2 rounded-md bg-blue-50 p-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-blue-900">Return within {formatCountdown(returnLeft)}</p>
                <button
                  type="button"
                  className="btn-primary w-full sm:w-auto"
                  onClick={() => {
                    setReason('');
                    setReturnTarget(order);
                  }}
                >
                  Return order
                </button>
              </div>
            )}
          </article>
        );
      })}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        message={`Order ${cancelTarget?.orderId} will be cancelled. This cannot be undone.`}
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        danger
        loading={busy}
        onConfirm={confirmCancel}
        onClose={() => setCancelTarget(null)}
      />

      <Modal open={Boolean(returnTarget)} onClose={() => setReturnTarget(null)} title="Return this order?" maxWidth="max-w-md">
        <div className="space-y-4">
          <p className="text-sm text-neutral-700">Tell us why you're returning order {returnTarget?.orderId} (optional).</p>
          <textarea
            className="input min-h-[96px]"
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setReturnTarget(null)} disabled={busy}>
              Keep order
            </button>
            <button type="button" className="btn-primary" onClick={confirmReturn} disabled={busy}>
              {busy ? 'Submitting…' : 'Request return'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
