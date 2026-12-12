import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { HelpCircle, Images, LayoutDashboard, LogOut, Megaphone, MessageSquare, Package, RotateCcw, ShoppingCart, Store, Tag, Users } from 'lucide-react';
import { api } from '../../lib/api.js';

const LINKS = [
  { to: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: 'products', label: 'Products', icon: Package },
  { to: 'orders', label: 'Orders', icon: ShoppingCart },
  { to: 'banners', label: 'Carousel', icon: Images },
  { to: 'returns', label: 'Returns', icon: RotateCcw },
  { to: 'customers', label: 'Customers', icon: Users },
  { to: 'site', label: 'Site notices', icon: Megaphone },
  { to: 'sellers', label: 'Sellers', icon: Store },
  { to: 'promo', label: 'Promo codes', icon: Tag },
  { to: 'tickets', label: 'Help tickets', icon: MessageSquare },
  { to: 'help', label: 'Help queries', icon: HelpCircle },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  // Every admin page is behind this check. Without a valid session, the user goes to login.
  useEffect(() => {
    let active = true;
    api('/admin/me')
      .then(() => active && setChecking(false))
      .catch(() => active && navigate('/admin/login', { replace: true }));
    return () => {
      active = false;
    };
  }, [navigate]);

  async function logout() {
    try {
      await api('/admin/logout', { method: 'POST' });
    } finally {
      navigate('/admin/login', { replace: true });
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        Checking session…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 md:flex">
      <aside className="border-b border-neutral-200 bg-white md:flex md:min-h-screen md:w-56 md:flex-col md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <Link to="/admin" className="flex items-center gap-2 text-neutral-900">
            <img src="/logo.png" alt="Trendorafind" className="h-10 w-auto" />
            <span className="text-sm text-neutral-500">Admin</span>
          </Link>
          <button type="button" onClick={logout} className="text-sm text-neutral-600 hover:text-neutral-900 md:hidden">
            Log out
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm ${
                  isActive ? 'bg-neutral-900 text-white' : 'text-neutral-700 hover:bg-neutral-100'
                }`
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-neutral-200 p-3 md:block">
          <Link to="/" className="block px-3 py-2 text-sm text-neutral-600 hover:text-neutral-900">View store</Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-600 hover:text-neutral-900">
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
