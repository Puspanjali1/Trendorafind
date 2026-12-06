import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime, formatINR } from '../../lib/format.js';
import { orderItems, variantLabel } from '../../lib/orders.js';

const STATUSES = ['Ordered', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

// Options in the status dropdown. "Ordered" is shown but cannot be selected again.
const ADMIN_OPTIONS = ['Ordered', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];

// Shows a badge for cancelled orders, otherwise a dropdown to change the status.
function StatusControl({ order, saving, onChange }) {
  if (order.status === 'Cancelled') {
    return <StatusBadge status="Cancelled" />;
  }
  return (
    <select
      className="input !w-auto !py-1 text-xs"
      value={order.status}
      disabled={saving}
      onChange={(e) => onChange(order, e.target.value)}
      aria-label={`Status for ${order.orderId}`}
    >
      {ADMIN_OPTIONS.map((s) => (
        <option
          key={s}
          value={s}
          disabled={s === 'Ordered' || (s === 'Cancelled' && order.status === 'Delivered')}
        >
          {s}
        </option>
      ))}
    </select>
  );
}

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [details, setDetails] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    const query = params.toString() ? `?${params}` : '';
    try {
      setOrders(await api(`/admin/orders${query}`));
    } catch (err) {
      toast.error(err.message);
      setOrders([]);
    }
  }, [status, search]);

  useEffect(() => {
    setOrders(null);
    load();
  }, [load]);

  async function updateStatus(order, newStatus) {
    setSavingId(order._id);
    try {
      const updated = await api(`/admin/orders/${order._id}/status`, {
        method: 'PATCH',
        body: { status: newStatus },
      });
      setOrders((list) => list.map((o) => (o._id === updated._id ? updated : o)));
      toast.success(`Order ${order.orderId} is now ${newStatus}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  }

  // Cancelling asks for confirmation first. Other changes apply straight away.
  function handleStatusChange(order, value) {
    if (value === 'Cancelled') setCancelTarget(order);
    else updateStatus(order, value);
  }

  // Permanently removes cancelled or delivered orders. Works on one order or on all of one status.
  async function performDelete() {
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'bulk') {
        const data = await api(`/admin/orders?status=${deleteTarget.status}`, { method: 'DELETE' });
        toast.success(`${data.deleted} ${deleteTarget.status.toLowerCase()} order(s) deleted permanently`);
      } else {
        await api(`/admin/orders/${deleteTarget.order._id}`, { method: 'DELETE' });
        toast.success(`Order ${deleteTarget.order.orderId} deleted permanently`);
        setDetails(null);
      }
      setDeleteTarget(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  function submitSearch(e) {
    e.preventDefault();
    setSearch(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Orders</h1>
        <p className="mt-1 text-sm text-neutral-600">Search by Order ID or mobile number, filter by status, and update progress.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700"
          onClick={() => setDeleteTarget({ kind: 'bulk', status: 'Cancelled' })}
        >
          <Trash2 size={14} /> Delete all cancelled
        </button>
        <button
          type="button"
          className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700"
          onClick={() => setDeleteTarget({ kind: 'bulk', status: 'Delivered' })}
        >
          <Trash2 size={14} /> Delete all delivered
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <form onSubmit={submitSearch} className="flex min-w-0 flex-1 gap-2">
          <input
            className="input min-w-0 flex-1"
            placeholder="Order ID or mobile number"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="btn-secondary flex-shrink-0" aria-label="Search">
            <Search size={16} />
          </button>
        </form>
        <select className="input sm:w-48" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {orders === null && <p className="text-sm text-neutral-500">Loading orders…</p>}

      {orders && orders.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-sm text-neutral-600">No orders match these filters.</p>
        </div>
      )}

      {orders && orders.length > 0 && (
        <>
          {/* Phones: one card per order */}
          <ul className="space-y-3 md:hidden">
            {orders.map((order) => {
              const cancelled = order.status === 'Cancelled';
              return (
                <li key={order._id} className={`card p-4 ${cancelled ? 'bg-red-50/60' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-sm text-neutral-900">{order.orderId}</span>
                    <StatusBadge status={order.status} />
                  </div>
                  <p className="mt-2 font-medium text-neutral-900">{order.customerName}</p>
                  <p className="text-xs text-neutral-500">{order.mobileNumber}</p>
                  {order.sellerId && <p className="text-xs font-medium text-blue-700">Seller: {order.sellerId.name}</p>}
                  <p className="mt-2 text-sm text-neutral-700">
                    {order.productName} × {order.quantity} · {formatINR(order.totalPrice)}
                  </p>
                  <p className="text-xs text-neutral-500">{formatDateTime(order.createdAt)}</p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <StatusControl order={order} saving={savingId === order._id} onChange={handleStatusChange} />
                    </div>
                    <button
                      type="button"
                      className="btn-secondary !py-1.5 text-xs"
                      onClick={() => setDetails(order)}
                    >
                      View details
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Larger screens: table */}
          <div className="card hidden overflow-x-auto md:block">
            <table className="min-w-full divide-y divide-neutral-200 text-sm">
              <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Order ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Qty</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Placed</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium"><span className="sr-only">Details</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.map((order) => {
                  const cancelled = order.status === 'Cancelled';
                  return (
                    <tr key={order._id} className={cancelled ? 'bg-red-50/60 text-neutral-500' : 'hover:bg-neutral-50'}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono">{order.orderId}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-neutral-900">{order.customerName}</p>
                        <p className="text-xs text-neutral-500">{order.mobileNumber}</p>
                  {order.sellerId && <p className="text-xs font-medium text-blue-700">Seller: {order.sellerId.name}</p>}
                      </td>
                      <td className="max-w-[180px] truncate px-4 py-3">{order.productName}</td>
                      <td className="px-4 py-3">{order.quantity}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatINR(order.totalPrice)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs">{formatDateTime(order.createdAt)}</td>
                      <td className="px-4 py-3">
                        <StatusControl order={order} saving={savingId === order._id} onChange={handleStatusChange} />
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          className="text-xs text-neutral-700 underline underline-offset-2 hover:text-neutral-900"
                          onClick={() => setDetails(order)}
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this order?"
        message={`Order ${cancelTarget?.orderId} will be marked Cancelled and will not be confirmed or delivered.`}
        confirmLabel="Yes, cancel order"
        cancelLabel="Keep order"
        danger
        loading={savingId === cancelTarget?._id}
        onConfirm={async () => {
          await updateStatus(cancelTarget, 'Cancelled');
          setCancelTarget(null);
        }}
        onClose={() => setCancelTarget(null)}
      />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete permanently?"
        message={
          deleteTarget?.kind === 'bulk'
            ? `Every ${deleteTarget.status.toLowerCase()} order will be removed from the database. This cannot be undone.`
            : `Order ${deleteTarget?.order?.orderId} will be removed from the database. This cannot be undone.`
        }
        confirmLabel="Delete permanently"
        danger
        loading={deleting}
        onConfirm={performDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <Modal open={Boolean(details)} onClose={() => setDetails(null)} title={`Order ${details?.orderId ?? ''}`}>
        {details && (
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-neutral-500">Status</dt>
              <dd className="mt-1"><StatusBadge status={details.status} /></dd>
            </div>
            <div>
              <dt className="text-neutral-500">Order date</dt>
              <dd className="font-medium">{formatDateTime(details.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Customer</dt>
              <dd className="font-medium">{details.customerName}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Mobile</dt>
              <dd className="font-medium">{details.mobileNumber}</dd>
            </div>
            {details.sellerId && (
              <div>
                <dt className="text-neutral-500">Seller</dt>
                <dd className="font-medium text-blue-700">{details.sellerId.name}</dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-neutral-500">Delivery address</dt>
              <dd className="font-medium break-words">{details.address}{details.pincode ? ` — ${details.pincode}` : ''}</dd>
            </div>
            <div className="space-y-3 sm:col-span-2">
              {orderItems(details).map((item, idx) => (
                <div key={idx} className="flex gap-4 rounded-md border border-neutral-200 p-3">
                  <img src={item.productImage} alt="" className="h-16 w-16 flex-shrink-0 rounded object-cover" />
                  <div className="min-w-0">
                    <p className="break-words font-medium">{item.productName}</p>
                    {variantLabel(item) && <p className="text-sm text-neutral-600">{variantLabel(item)}</p>}
                    <p className="text-neutral-600">
                      {item.quantity} × {formatINR(item.priceAtPurchase)}
                    </p>
                  </div>
                </div>
              ))}
              <p className="text-right font-semibold">Total: {formatINR(details.totalPrice)}</p>
            </div>
            {details.confirmedAt && (
              <div>
                <dt className="text-neutral-500">Confirmed at</dt>
                <dd className="font-medium">{formatDateTime(details.confirmedAt)}</dd>
              </div>
            )}
            {details.cancelledAt && (
              <div>
                <dt className="text-neutral-500">Cancelled at</dt>
                <dd className="font-medium">{formatDateTime(details.cancelledAt)}</dd>
              </div>
            )}
            {details.statusUpdatedAt && (
              <div>
                <dt className="text-neutral-500">Last status update</dt>
                <dd className="font-medium">{formatDateTime(details.statusUpdatedAt)}</dd>
              </div>
            )}
          </dl>
        )}
        {details && ['Cancelled', 'Delivered'].includes(details.status) && (
          <div className="mt-6 border-t border-neutral-200 pt-4">
            <button
              type="button"
              className="btn-secondary w-full text-red-600 hover:text-red-700"
              onClick={() => setDeleteTarget({ kind: 'one', order: details })}
            >
              <Trash2 size={16} /> Delete this order permanently
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
