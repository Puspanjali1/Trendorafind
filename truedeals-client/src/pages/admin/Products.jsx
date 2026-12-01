import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Pin, PinOff, Plus, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import ProductFormModal from './ProductFormModal.jsx';
import { api } from '../../lib/api.js';
import { formatINR } from '../../lib/format.js';

export default function Products() {
  const [products, setProducts] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setProducts(await api('/admin/products'));
    } catch (err) {
      toast.error(err.message);
      setProducts([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function togglePin(product) {
    try {
      await api(`/admin/products/${product._id}/pin`, {
        method: 'PATCH',
        body: { isPinned: !product.isPinned },
      });
      toast.success(product.isPinned ? 'Product unpinned' : 'Product pinned to top');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    setDeletingBusy(true);
    try {
      await api(`/admin/products/${deleting._id}`, { method: 'DELETE' });
      toast.success('Product deleted');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(product) {
    setEditing(product);
    setFormOpen(true);
  }

  function handleSaved() {
    setFormOpen(false);
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Products</h1>
          <p className="mt-1 text-sm text-neutral-600">Pinned products appear first on the shop page.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add product
        </button>
      </div>

      {products === null && <p className="text-sm text-neutral-500">Loading products…</p>}

      {products && products.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-sm text-neutral-600">No products yet. Add your first product to get started.</p>
        </div>
      )}

      {products && products.length > 0 && (
        <ul className="space-y-3">
          {products.map((product) => (
            <li key={product._id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <img src={product.imageUrl} alt={product.name} className="h-20 w-20 flex-shrink-0 rounded object-cover" />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-medium text-neutral-900">{product.name}</p>
                  {product.isPinned && (
                    <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-xs text-white">Pinned</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-neutral-700">
                  {formatINR(product.price)}
                  {product.originalPrice > product.price && (
                    <span className="ml-2 text-neutral-500 line-through">{formatINR(product.originalPrice)}</span>
                  )}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-neutral-500">{product.description}</p>
              </div>

              <div className="flex flex-wrap gap-2 sm:flex-col">
                <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => togglePin(product)}>
                  {product.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                  {product.isPinned ? 'Unpin' : 'Pin'}
                </button>
                <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => openEdit(product)}>
                  <Pencil size={14} /> Edit
                </button>
                <button type="button" className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setDeleting(product)}>
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {formOpen && (
        <ProductFormModal
          product={editing}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete product?"
        message={`"${deleting?.name}" and its image will be removed. Existing orders keep their saved product details.`}
        confirmLabel="Delete"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
