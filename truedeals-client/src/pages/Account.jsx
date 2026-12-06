import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { shopPath } from '../lib/referral.js';
import Header from '../components/Header.jsx';
import ProfileTab from './account/ProfileTab.jsx';
import OrdersTab from './account/OrdersTab.jsx';
import TicketsTab from './account/TicketsTab.jsx';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'orders', label: 'My orders' },
  { key: 'help', label: 'Help tickets' },
];

export default function Account() {
  const { customer, ready } = useAuth();
  const [tab, setTab] = useState('profile');

  if (!ready) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">Loading…</div>;
  }
  if (!customer) {
    return <Navigate to={shopPath('/login?next=/account')} replace />;
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-10">
        <Link to="/" className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900">
          <ArrowLeft size={16} /> Back to homepage
        </Link>

        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-neutral-900">Hello, {customer.name.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-neutral-600">Manage your profile, orders, and help requests.</p>
        </div>

        <div className="mb-6 grid grid-cols-3 gap-1 rounded-lg bg-neutral-200 p-1" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-md py-2 text-xs font-medium transition sm:text-sm ${
                tab === t.key ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'profile' && <ProfileTab />}
        {tab === 'orders' && <OrdersTab />}
        {tab === 'help' && <TicketsTab />}
      </main>
    </div>
  );
}
