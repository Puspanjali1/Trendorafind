import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import StatusBadge from '../../components/StatusBadge.jsx';
import AccountSettings from './AccountSettings.jsx';
import { api } from '../../lib/api.js';

const STATUS_ORDER = ['Pending', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

function StatCard({ label, value, status }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-neutral-600">{label}</p>
        {status && <StatusBadge status={status} />}
      </div>
      <p className="mt-2 text-2xl font-semibold text-neutral-900">{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/admin/stats')
      .then(setStats)
      .catch((err) => {
        setError(err.message);
        toast.error(err.message);
      });
  }, []);

  if (error) {
    return <p role="alert" className="text-sm text-red-700">{error}</p>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Dashboard</h1>
        <p className="mt-1 text-sm text-neutral-600">An overview of products and orders.</p>
      </div>

      {!stats ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="card h-24 animate-pulse bg-neutral-100" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total products" value={stats.totalProducts} />
            <StatCard label="Total orders" value={stats.totalOrders} />
          </div>

          <div>
            <h2 className="mb-3 text-sm font-medium text-neutral-700">Orders by status</h2>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              {STATUS_ORDER.map((status) => (
                <StatCard key={status} label={status} value={stats.byStatus[status] ?? 0} status={status} />
              ))}
            </div>
          </div>
        </>
      )}

      <AccountSettings />
    </div>
  );
}
