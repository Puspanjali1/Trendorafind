import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import HelpModal from './HelpModal.jsx';
import AuthRequiredModal from './AuthRequiredModal.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const navLink = ({ isActive }) =>
  `text-sm transition ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'}`;

const mobileLink = ({ isActive }) =>
  `block py-2 text-base ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-700'}`;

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
        <Link to="/" aria-label="Truedeals home" className="flex flex-shrink-0 items-center">
          <img src="/logo.png" alt="Truedeals" className="h-10 w-auto sm:h-12" />
        </Link>

        <div className="flex flex-shrink-0 items-center gap-3 sm:gap-4 lg:gap-6">
          <nav className="hidden items-center gap-5 md:flex lg:gap-6">
            <NavLink to="/" end className={navLink}>Home</NavLink>
            {customer && (
              <button type="button" onClick={openTrack} className="text-sm text-neutral-600 hover:text-neutral-900">
                Track Your Order
              </button>
            )}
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
            className="flex items-center rounded p-2 text-neutral-800 hover:bg-neutral-100 md:hidden"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="border-t border-neutral-200 bg-white px-4 py-2 md:hidden">
          <NavLink to="/" end className={mobileLink} onClick={() => setMenuOpen(false)}>Home</NavLink>
          {customer && (
            <button type="button" onClick={openTrack} className="block w-full py-2 text-left text-base text-neutral-700">
              Track Your Order
            </button>
          )}
          <button type="button" onClick={openHelp} className="block w-full py-2 text-left text-base text-neutral-700">
            Help
          </button>
          {customer ? (
            <NavLink to="/account" className={mobileLink} onClick={() => setMenuOpen(false)}>My account</NavLink>
          ) : (
            <div className="flex gap-3 py-3">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="btn-secondary flex-1">Log in</Link>
              <Link to="/signup" onClick={() => setMenuOpen(false)} className="btn-primary flex-1">Sign up</Link>
            </div>
          )}
        </nav>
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
