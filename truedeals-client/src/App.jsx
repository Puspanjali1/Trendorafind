import { Routes, Route, Navigate, Link } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Track from './pages/Track.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import AdminLogin from './pages/admin/AdminLogin.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import Dashboard from './pages/admin/Dashboard.jsx';
import Products from './pages/admin/Products.jsx';
import Orders from './pages/admin/Orders.jsx';
import HelpQueries from './pages/admin/HelpQueries.jsx';
import Banners from './pages/admin/Banners.jsx';
import Returns from './pages/admin/Returns.jsx';

function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link to="/" className="btn-secondary">Back to shop</Link>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/track" element={<Track />} />
      <Route path="/product/:id" element={<ProductDetail />} />
      <Route path="/cart" element={<Cart />} />

      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="orders" element={<Orders />} />
        <Route path="banners" element={<Banners />} />
        <Route path="returns" element={<Returns />} />
        <Route path="help" element={<HelpQueries />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
