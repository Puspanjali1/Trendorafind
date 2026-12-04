import { useCallback, useEffect, useMemo, useState } from 'react';
import Header from '../components/Header.jsx';
import ProductCard from '../components/ProductCard.jsx';
import OrderModal from '../components/OrderModal.jsx';
import VariantModal from '../components/VariantModal.jsx';
import HeroCarousel from '../components/HeroCarousel.jsx';
import SearchBar from '../components/SearchBar.jsx';
import CategoryBar from '../components/CategoryBar.jsx';
import { api } from '../lib/api.js';
import { ALL_CATEGORY } from '../lib/categories.js';
import { matchesQuery } from '../lib/search.js';

function SkeletonCard() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="aspect-square bg-neutral-100" />
      <div className="space-y-3 p-4">
        <div className="h-4 w-3/4 rounded bg-neutral-200" />
        <div className="h-4 w-1/3 rounded bg-neutral-200" />
      </div>
    </div>
  );
}

export default function Landing() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [orderProduct, setOrderProduct] = useState(null);
  const [cartProduct, setCartProduct] = useState(null);
  const [banners, setBanners] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(ALL_CATEGORY);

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

  const all = products ?? [];

  // Suggestions appear under the search bar as the customer types.
  const suggestions = useMemo(
    () => (query.trim() ? all.filter((p) => matchesQuery(p, query)).slice(0, 6) : []),
    [all, query]
  );

  // The grid shows the chosen category, filtered by the search text.
  const visible = useMemo(
    () =>
      all.filter(
        (p) => (category === ALL_CATEGORY || p.category === category) && matchesQuery(p, query)
      ),
    [all, query, category]
  );

  return (
    <div className="min-h-screen bg-white">
      <Header />

      <div className="border-b border-neutral-200">
        <div className="mx-auto max-w-3xl px-4 pb-3 pt-3">
          <SearchBar value={query} onChange={setQuery} suggestions={suggestions} />
        </div>
        <div className="mx-auto max-w-6xl px-2">
          <CategoryBar active={category} onSelect={setCategory} />
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        {banners.length > 0 && (
          <div className="mb-8">
            <HeroCarousel banners={banners} />
          </div>
        )}

        {error && (
          <div role="alert" className="mb-6 flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-red-700">{error}</p>
            <button type="button" className="btn-secondary" onClick={load}>Try again</button>
          </div>
        )}

        {products === null && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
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

        {products && products.length > 0 && visible.length === 0 && (
          <div className="rounded-lg border border-dashed border-neutral-300 py-16 text-center">
            <p className="text-sm text-neutral-600">
              No products match {query.trim() ? `"${query.trim()}"` : 'this category'}.
            </p>
          </div>
        )}

        {visible.length > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((product) => (
              <ProductCard
                key={product._id}
                product={product}
                onOrder={setOrderProduct}
                onAddToCart={setCartProduct}
              />
            ))}
          </div>
        )}
      </main>

      {orderProduct && <OrderModal product={orderProduct} onClose={() => setOrderProduct(null)} />}
      {cartProduct && <VariantModal product={cartProduct} onClose={() => setCartProduct(null)} />}

      <footer className="mt-16 border-t border-neutral-200 py-6 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Truedeals
      </footer>
    </div>
  );
}
