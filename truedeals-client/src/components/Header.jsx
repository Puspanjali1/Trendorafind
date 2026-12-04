import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShoppingCart, X } from 'lucide-react';
import HelpModal from './HelpModal.jsx';
import { useCart } from '../context/CartContext.jsx';

const navLink = ({ isActive }) =>
  `text-sm transition ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'}`;

const mobileLink = ({ isActive }) =>
  `block py-2 text-base ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-700'}`;

export default function Header() {
  const { count } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const openHelp = () => {
    setMenuOpen(false);
    setHelpOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" aria-label="Truedeals home" className="flex flex-shrink-0 items-center">
          <img src="/logo.png" alt="Truedeals" className="h-10 w-auto sm:h-12" />
        </Link>

        {/* Links and cart sit together on the right, all centred on the same line */}
        <div className="flex items-center gap-5 lg:gap-7">
          <nav className="hidden items-center gap-5 md:flex lg:gap-7">
            <NavLink to="/" end className={navLink}>Home</NavLink>
            <NavLink to="/track" className={navLink}>Track Your Order</NavLink>
            <button type="button" onClick={openHelp} className="text-sm text-neutral-600 hover:text-neutral-900">
              Help
            </button>
          </nav>

          <Link
            to="/cart"
            aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}
            className="relative flex items-center rounded p-2 text-neutral-800 hover:bg-neutral-100"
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
          <NavLink to="/track" className={mobileLink} onClick={() => setMenuOpen(false)}>Track Your Order</NavLink>
          <button type="button" onClick={openHelp} className="block w-full py-2 text-left text-base text-neutral-700">
            Help
          </button>
        </nav>
      )}

      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
    </header>
  );
}
