import { useCallback, useEffect, useState } from 'react';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import HeroCarousel from '../components/HeroCarousel.jsx';
import OrderModal from '../components/OrderModal.jsx';
import { api } from '../lib/api.js';

function SkeletonCard() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="aspect-square bg-neutral-100" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-neutral-200" />
        <div className="h-4 w-1/3 rounded bg-neutral-200" />
        <div className="h-9 rounded bg-neutral-200" />
      </div>
    </div>
  );
}

export default function Landing() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [banners, setBanners] = useState([]);

  const load = useCallback(async () => {
    setError('');
    try {
      setProducts(await api('/products'));
    } catch (err) {
      setError(err.message);
      setProducts((prev) => prev ?? []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // The carousel is optional. If loading fails, the page still works without it.
  useEffect(() => {
    api('/banners')
      .then(setBanners)
      .catch(() => setBanners([]));
  }, []);

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        {banners.length > 0 && (
          <div className="mb-10">
            <HeroCarousel banners={banners} />
          </div>
        )}

        <section className="mb-8">
          <h1 className="text-2xl font-semibold text-neutral-900">Shop</h1>
          <p className="mt-2 max-w-xl text-sm text-neutral-600">
            Place an order with your name, mobile number, and delivery address. No account is needed.
          </p>
        </section>

        {error && (
          <div role="alert" className="mb-6 flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" className="btn-secondary" onClick={load}>Try again</button>
          </div>
        )}

        {products === null && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        )}

        {products && products.length === 0 && !error && (
          <div className="rounded-lg border border-dashed border-neutral-300 py-16 text-center">
            <p className="text-sm text-neutral-600">No products are available right now. Please check back soon.</p>
          </div>
        )}

        {products && products.length > 0 && (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} onOrder={setSelected} />
            ))}
          </div>
        )}
      </main>

      {selected && <OrderModal product={selected} onClose={() => setSelected(null)} />}

      <footer className="mt-16 border-t border-neutral-200 py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Truedeals
      </footer>
    </div>
  );
}
