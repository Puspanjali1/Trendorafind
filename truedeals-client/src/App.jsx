import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import Account from './pages/Account.jsx';
import Track from './pages/Track.jsx';
import RequireCustomer from './components/RequireCustomer.jsx';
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
import SiteNotices from './components/SiteNotices.jsx';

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

export default function App() {
  const { pathname } = useLocation();
  return (
    <>
    {!pathname.startsWith('/admin') && <SiteNotices />}
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/product/:id" element={<ProductDetail />} />
      <Route path="/cart" element={<Cart />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/account" element={<Account />} />
      <Route path="/track" element={<RequireCustomer><Track /></RequireCustomer>} />

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="orders" element={<Orders />} />
        <Route path="customers" element={<Customers />} />
        <Route path="site" element={<SiteSettings />} />
        <Route path="tickets" element={<Tickets />} />
        <Route path="returns" element={<Returns />} />
        <Route path="banners" element={<Banners />} />
        <Route path="help" element={<HelpQueries />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
    </>
  );
}
