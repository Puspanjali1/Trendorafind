import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Account from './pages/Account.jsx';
import Track from './pages/Track.jsx';
import SellerLogin from './pages/SellerLogin.jsx';
import SellerDashboard from './pages/SellerDashboard.jsx';
import RequireCustomer from './components/RequireCustomer.jsx';
import SiteNotices from './components/SiteNotices.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Products from './pages/admin/Products.jsx';
import Orders from './pages/admin/Orders.jsx';
import HelpQueries from './pages/admin/HelpQueries.jsx';
import Banners from './pages/admin/Banners.jsx';
import Returns from './pages/admin/Returns.jsx';
import Tickets from './pages/admin/Tickets.jsx';
import Customers from './pages/admin/Customers.jsx';
import SiteSettings from './pages/admin/SiteSettings.jsx';
import Sellers from './pages/admin/Sellers.jsx';
import { api } from './lib/api.js';
import { saveReferral, slugFromPath } from './lib/referral.js';

const NO_CODE_PATHS = ['admin', 'seller', 'share', 'api', 'help'];

function NotFound() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-neutral-600">{pathname}</p>
      <a href="/" className="btn-secondary">Back to shop</a>
    </div>
  );
}

// Every shop page. Under a seller link, the pages are the same, with the seller code kept in the address.
function ShopRoutes({ location }) {
  return (
    <>
      {!location.pathname.startsWith('/admin') && <SiteNotices />}
      <Routes location={location}>
        <Route path="/" element={<Landing />} />
        <Route path="/product/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/account" element={<Account />} />
        <Route path="/track" element={<RequireCustomer><Track /></RequireCustomer>} />
        <Route path="/seller/login" element={<SellerLogin />} />
        <Route path="/seller" element={<SellerDashboard />} />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="orders" element={<Orders />} />
          <Route path="customers" element={<Customers />} />
          <Route path="sellers" element={<Sellers />} />
          <Route path="tickets" element={<Tickets />} />
          <Route path="returns" element={<Returns />} />
          <Route path="banners" element={<Banners />} />
          <Route path="site" element={<SiteSettings />} />
          <Route path="help" element={<HelpQueries />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

// Keeps shoppers under the seller code. Links like /cart become /x23g/cart while the link is open.
function KeepSellerCode({ slug, children }) {
  const navigate = useNavigate();

  useEffect(() => {
    function onClick(e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest?.('a[href]');
      if (!link || link.target === '_blank') return;

      const href = link.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;

      const path = href.split(/[?#]/)[0];
      const first = path.split('/')[1] ?? '';
      // Admin, seller portal, share links, and help are not shop pages, so they keep their own address.
      if (NO_CODE_PATHS.includes(first)) return;
      if (path === `/${slug}` || path.startsWith(`/${slug}/`)) return;

      e.preventDefault();
      e.stopPropagation();
      navigate(`/${slug}${href === '/' ? '' : href}`);
    }

    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [slug, navigate]);

  return children;
}

// Opens the shop under a seller link. Unknown codes show the "Page not found" page.
function SellerShop({ slug }) {
  const location = useLocation();
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let active = true;
    setStatus('loading');
    api(`/sellers/resolve/${slug}`)
      .then(() => {
        if (!active) return;
        saveReferral(slug);
        setStatus('ok');
      })
      .catch(() => {
        if (active) setStatus('missing');
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (status === 'loading') {
    return <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">Loading…</div>;
  }
  // A deleted or unknown seller link opens the main landing page.
  if (status === 'missing') return <Navigate to="/" replace />;

  const inner = location.pathname.slice(slug.length + 1) || '/';
  return (
    <KeepSellerCode slug={slug}>
      <ShopRoutes location={{ ...location, pathname: inner }} />
    </KeepSellerCode>
  );
}

export default function App() {
  const location = useLocation();
  const slug = slugFromPath(location.pathname);
  if (slug) return <SellerShop slug={slug} />;
  return <ShopRoutes location={location} />;
}
