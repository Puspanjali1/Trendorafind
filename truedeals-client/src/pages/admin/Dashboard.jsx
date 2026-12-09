import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/StatusBadge.jsx';
import ReturnBadge from '../../components/ReturnBadge.jsx';
import AccountSettings from './AccountSettings.jsx';
import { api } from '../../lib/api.js';

// Stages after the order is placed. "Total orders" holds orders still waiting to be confirmed.
const STAGES = ['Confirmed', 'Shipped', 'Out for Delivery', 'Delivered', 'Cancelled'];
const RETURN_STATES = ['Requested', 'Approved', 'Returned', 'Rejected'];

function StatCard({ label, value, status, hint }) {
  return (
    <div className="card p-4">
      <div className="flex flex-col items-start gap-2">
        <p className="text-sm text-neutral-600">{label}</p>
        {status && <StatusBadge status={status} />}
      </div>
      <p className="mt-2 text-2xl font-semibold text-neutral-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [visits, setVisits] = useState(null);

  useEffect(() => {
    api('/admin/stats')
      .then(setStats)
      .catch((err) => {
        setError(err.message);
        toast.error(err.message);
      });
  }, []);

  // Refreshes the visitor count every 15 seconds, so it stays live while the dashboard is open.
  useEffect(() => {
    const load = () => api('/admin/visits').then(setVisits).catch(() => {});
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);

  if (error) {
    return <p role="alert" className="text-sm text-red-700">{error}</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-600">An overview of products, orders, and returns.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard
          label="Visitors today"
          value={visits?.today ?? '…'}
          hint="Unique visitors since midnight (India time). Resets to 0 every night."
        />
      </div>

      {!stats ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-neutral-100" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total products" value={stats.totalProducts} />
            <StatCard
              label="Total orders"
              value={stats.totalOrders}
              hint="Waiting to be confirmed. Confirming moves an order out of here."
            />
          </div>

          <div>
            <h2 className="mb-3 text-sm font-medium text-neutral-700">Order progress</h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {STAGES.map((status) => (
                <StatCard key={status} label={status} value={stats.byStatus[status] ?? 0} status={status} />
              ))}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-neutral-700">Return orders</h2>
              <Link to="/admin/returns" className="text-sm text-neutral-600 underline underline-offset-2 hover:text-neutral-900">
                Manage returns
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {RETURN_STATES.map((state) => (
                <div key={state} className="card p-4">
                  <div className="flex flex-col items-start gap-2">
                    <p className="text-sm text-neutral-600">{state}</p>
                    <ReturnBadge status={state} />
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-neutral-900">{stats.returns?.[state] ?? 0}</p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <AccountSettings />
    </div>
  );
}
