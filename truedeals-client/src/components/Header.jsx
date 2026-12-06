import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import HelpModal from './HelpModal.jsx';
import AuthRequiredModal from './AuthRequiredModal.jsx';
import { useCart } from '../context/CartContext.jsx';
import { shopPath } from '../lib/referral.js';
import { useAuth } from '../context/AuthContext.jsx';

const navLink = ({ isActive }) =>
  `text-sm transition ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'}`;

const mobileLink = ({ isActive }) =>
  `block px-2 py-3 text-base ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-700'}`;

export default function Header() {
  const { count } = useCart();
  const { customer } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onProductPage = pathname.startsWith('/product/');
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  // Tracking needs an account. Guests see the log in / sign up prompt instead.
  function openTrack() {
    setMenuOpen(false);
    if (customer) navigate('/track');
    else setAuthOpen(true);
  }

  const openHelp = () => {
    setMenuOpen(false);
    setHelpOpen(true);
  };

  const initial = customer?.name?.charAt(0).toUpperCase() ?? '';

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link to="/" aria-label="Trendorafind home" className="flex flex-shrink-0 items-center">
          <img src="/logo.png" alt="Trendorafind" className="h-10 w-auto sm:h-12" />
        </Link>

        <div className="flex flex-shrink-0 items-center gap-3 sm:gap-4 lg:gap-6">
          <nav className="hidden items-center gap-5 md:flex lg:gap-6">
            <NavLink to={shopPath('/seller/login')} className={navLink}>Seller</NavLink>
            <button type="button" onClick={openHelp} className="text-sm text-neutral-600 hover:text-neutral-900">
              Help
            </button>
          </nav>

          {!customer && (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="btn-secondary !py-1.5 text-sm">Log in</Link>
              <Link to="/signup" className="btn-primary !py-1.5 text-sm">Sign up</Link>
            </div>
          )}

          {customer && (
            <Link
              to="/account"
              aria-label="My account"
              title={customer.name}
              className="hidden h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-sm font-semibold text-white ring-offset-2 hover:ring-2 hover:ring-neutral-300 md:flex"
            >
              {customer.avatarUrl ? (
                <img src={customer.avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initial
              )}
            </Link>
          )}

          <Link
            to="/cart"
            aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            className="relative hidden items-center rounded p-2 text-neutral-800 hover:bg-neutral-100 md:flex"
          >
            <ShoppingCart size={22} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[11px] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>

          <button
            type="button"
            className={`flex items-center rounded p-2 text-neutral-800 hover:bg-neutral-100 md:hidden ${menuOpen ? 'invisible' : ''}`}
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-black/40" />
          <aside className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-neutral-200 p-4">
              <img src="/logo.png" alt="Trendorafind" className="h-9 w-auto" />
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="rounded p-1 text-neutral-700 hover:bg-neutral-100">
                <X size={22} />
              </button>
            </div>

            {customer ? (
              <div className="flex items-center gap-3 border-b border-neutral-200 p-4">
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-900 font-semibold text-white">
                  {customer.avatarUrl ? <img src={customer.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
                </div>
                <p className="min-w-0 flex-1 truncate font-medium text-neutral-900">{customer.name}</p>
                <Link
                  to="/account"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
                >
                  Edit
                </Link>
              </div>
            ) : (
              <div className="flex gap-3 border-b border-neutral-200 p-4">
                <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1">Log in</Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary flex-1">Sign up</Link>
              </div>
            )}

            <nav className="flex flex-col p-2">
              <NavLink to={shopPath('/seller/login')} className={mobileLink} onClick={() => setMenuOpen(false)}>Seller</NavLink>
              <button type="button" onClick={openHelp} className="block w-full px-2 py-3 text-left text-base text-neutral-700">
                Help
              </button>
              {customer && (
                <NavLink to="/account" className={mobileLink} onClick={() => setMenuOpen(false)}>My account</NavLink>
              )}
            </nav>
          </aside>
        </div>
      )}

      {/* Phones only: floating bar with cart and profile (or Login / Signup for guests) */}
      {!onProductPage && (
      <div className="fixed bottom-4 left-1/2 z-40 -translate-x-1/2 md:hidden">
        <div className="flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-lg ring-1 ring-neutral-200">
          <Link
            to="/cart"
            aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-neutral-900 hover:bg-neutral-100"
          >
            <ShoppingCart size={22} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[11px] font-semibold text-white">
                {count}
              </span>
            )}
          </Link>

          {customer ? (
            <Link
              to="/account"
              aria-label="My account"
              className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-sm font-semibold text-white"
            >
              {customer.avatarUrl ? <img src={customer.avatarUrl} alt="" className="h-full w-full object-cover" /> : initial}
            </Link>
          ) : (
            <Link to="/login" className="whitespace-nowrap rounded-full bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
              Login / Signup
            </Link>
          )}
        </div>
      </div>
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <AuthRequiredModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        nextPath="/track"
        message="Log in or sign up to track your orders and see their status."
      />
    </header>
  );
}
