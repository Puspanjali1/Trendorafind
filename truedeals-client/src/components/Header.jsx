import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import HelpModal from './HelpModal.jsx';

const desktopLink = ({ isActive }) =>
  `text-sm transition ${
    isActive ? 'font-medium text-neutral-900' : 'text-neutral-600 hover:text-neutral-900'
  }`;

const mobileLink = ({ isActive }) =>
  `block py-2 text-base ${isActive ? 'font-medium text-neutral-900' : 'text-neutral-700'}`;

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const openHelp = () => {
    setMenuOpen(false);
    setHelpOpen(true);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link to="/" aria-label="Truedeals home">
          <img src="/logo.png" alt="Truedeals" className="h-12 w-auto" />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <NavLink to="/" end className={desktopLink}>Home</NavLink>
          <NavLink to="/track" className={desktopLink}>Track Your Order</NavLink>
          <button type="button" onClick={openHelp} className="text-sm text-neutral-600 hover:text-neutral-900">
            Help
          </button>
        </nav>

        <button
          type="button"
          className="rounded p-2 text-neutral-800 hover:bg-neutral-100 md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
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
