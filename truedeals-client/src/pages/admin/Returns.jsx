import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, RotateCcw, X } from 'lucide-react';
import ReturnBadge from '../../components/ReturnBadge.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime, formatINR } from '../../lib/format.js';

const TABS = [
  { key: '', label: 'All' },
  { key: 'Requested', label: 'Requested' },
  { key: 'Approved', label: 'Approved' },
  { key: 'Returned', label: 'Returned' },
  { key: 'Rejected', label: 'Rejected' },
];

export default function Returns() {
  const [returns, setReturns] = useState(null);
  const [tab, setTab] = useState('');
  const [savingId, setSavingId] = useState(null);

  const load = useCallback(async () => {
    setReturns(null);
    try {
      setReturns(await api(`/admin/returns${tab ? `?status=${tab}` : ''}`));
    } catch (err) {
      toast.error(err.message);
      setReturns([]);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(order, status) {
    setSavingId(order._id);
    try {
      await api(`/admin/returns/${order._id}/status`, { method: 'PATCH', body: { status } });
      toast.success(`Return for ${order.orderId} is now ${status.toLowerCase()}`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Return orders</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Customers can request a return within 24 hours of delivery. Approve or reject each request, then mark it returned once the item is back.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key || 'all'}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tab === t.key ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {returns === null && <p className="text-sm text-neutral-500">Loading return requests…</p>}

      {returns && returns.length === 0 && (
        <div className="card flex flex-col items-center gap-2 py-16 text-center">
          <RotateCcw size={32} className="text-neutral-400" />
          <p className="text-sm text-neutral-600">No return requests here yet.</p>
        </div>
      )}

      {returns && returns.length > 0 && (
        <ul className="space-y-3">
          {returns.map((order) => {
            const r = order.returnRequest;
            const saving = savingId === order._id;
            return (
              <li key={order._id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-sm text-neutral-900">{order.orderId}</p>
                    <p className="mt-1 font-medium text-neutral-900">{order.customerName}</p>
                    <p className="text-xs text-neutral-500">{order.mobileNumber}</p>
                  </div>
                  <ReturnBadge status={r.status} />
                </div>

                <div className="mt-3 flex gap-3 rounded-md bg-neutral-50 p-3">
                  <img src={order.productImage} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-neutral-900">{order.productName}</p>
                    <p className="text-neutral-600">
                      {order.quantity} item{order.quantity === 1 ? '' : 's'} · {formatINR(order.totalPrice)}
                    </p>
                  </div>
                </div>

                <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-neutral-500">Requested</dt>
                    <dd>{formatDateTime(r.requestedAt)}</dd>
                  </div>
                  <div>
                    <dt className="text-neutral-500">Delivered</dt>
                    <dd>{formatDateTime(order.deliveredAt)}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-neutral-500">Reason</dt>
                    <dd className="break-words">{r.reason || <span className="text-neutral-400">No reason given</span>}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-neutral-500">Delivery address</dt>
                    <dd className="break-words">{order.address}</dd>
                  </div>
                </dl>

                {(r.status === 'Requested' || r.status === 'Approved') && (
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    {r.status === 'Requested' && (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          disabled={saving}
                          onClick={() => setStatus(order, 'Approved')}
                        >
                          <Check size={16} /> Approve return
                        </button>
                        <button
                          type="button"
                          className="btn-secondary text-red-600 hover:text-red-700"
                          disabled={saving}
                          onClick={() => setStatus(order, 'Rejected')}
                        >
                          <X size={16} /> Reject
                        </button>
                      </>
                    )}
                    {r.status === 'Approved' && (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled={saving}
                        onClick={() => setStatus(order, 'Returned')}
                      >
                        <Check size={16} /> Mark as returned
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
