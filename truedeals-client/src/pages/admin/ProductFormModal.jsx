import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Trash2, X } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import { api } from '../../lib/api.js';
import { PRODUCT_CATEGORIES } from '../../lib/categories.js';
import { SHOE_SIZE_OPTIONS, SIZE_OPTIONS } from '../../lib/sizes.js';

const MAX_PHOTOS = 7;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const FASHION = 'Fashion';

const newColor = () => ({
  id: crypto.randomUUID(),
  name: '',
  hex: '#000000',
  existing: [], // photos already uploaded: { url, fileId }
  newFiles: [], // photos chosen now
});

// Shows a photo chosen in this form, and frees its preview when it changes.
function FilePreview({ file, onRemove }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return (
    <div className="relative h-16 w-16 overflow-hidden rounded-md border border-neutral-200">
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      <button type="button" onClick={onRemove} aria-label="Remove photo" className="absolute right-0.5 top-0.5 rounded-full bg-white/90 p-0.5 text-neutral-800 shadow">
        <X size={12} />
      </button>
    </div>
  );
}

// product is null when creating. Each color has its own photos (up to 7).
export default function ProductFormModal({ product, onClose, onSaved }) {
  const editing = Boolean(product);
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price?.toString() ?? '',
    originalPrice: product?.originalPrice?.toString() ?? '',
    category: product?.category ?? 'General',
  });
  const [sizes, setSizes] = useState(product?.sizes ?? []);
  const [colors, setColors] = useState(
    product?.colors?.length
      ? product.colors.map((c) => ({ id: crypto.randomUUID(), name: c.name, hex: c.hex, existing: c.images ?? [], newFiles: [] }))
      : [newColor()]
  );
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isFashion = form.category === FASHION;

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function updateColor(id, changes) {
    setColors((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes } : c)));
  }

  function addPhotos(id, fileList) {
    const color = colors.find((c) => c.id === id);
    const room = MAX_PHOTOS - color.existing.length - color.newFiles.length;
    const picked = Array.from(fileList);
    if (picked.length > room) {
      toast.error(`A color can have up to ${MAX_PHOTOS} photos`);
    }
    const valid = picked.slice(0, Math.max(room, 0)).filter((f) => {
      if (!ACCEPTED.includes(f.type)) {
        toast.error('Use JPG, PNG, or WEBP photos');
        return false;
      }
      if (f.size > MAX_BYTES) {
        toast.error('Each photo must be 5 MB or smaller');
        return false;
      }
      return true;
    });
    updateColor(id, { newFiles: [...color.newFiles, ...valid] });
  }

  function toggleSize(size) {
    setSizes((prev) => (prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]));
  }

  function validate() {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter a product name';
    if (form.description.trim().length < 5) found.description = 'Add a short description';
    const price = Number(form.price);
    if (form.price === '' || Number.isNaN(price) || price < 0) found.price = 'Enter a valid price';
    if (form.originalPrice !== '' && (Number.isNaN(Number(form.originalPrice)) || Number(form.originalPrice) < 0)) {
      found.originalPrice = 'Enter a valid original price';
    }
    if (colors.length === 0) found.colors = 'Add at least one color';
    if (colors.some((c) => !c.name.trim())) found.colors = 'Give every color a name';
    if (colors.some((c) => c.existing.length + c.newFiles.length === 0)) {
      found.colors = 'Each color needs at least one photo';
    }
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('description', form.description.trim());
    fd.append('price', form.price);
    if (editing || form.originalPrice !== '') fd.append('originalPrice', form.originalPrice);
    fd.append('category', form.category);
    fd.append('sizes', JSON.stringify(isFashion ? sizes : []));

    // Each color sends the photos to keep. New photos go in fields named img_<colorIndex>.
    fd.append(
      'colors',
      JSON.stringify(
        colors.map((c) => ({
          name: c.name.trim(),
          hex: c.hex,
          keep: c.existing.map((img) => ({ url: img.url, fileId: img.fileId })),
        }))
      )
    );
    colors.forEach((c, i) => c.newFiles.forEach((file) => fd.append(`img_${i}`, file)));

    setSubmitting(true);
    try {
      await api(editing ? `/admin/products/${product._id}` : '/admin/products', {
        method: editing ? 'PATCH' : 'POST',
        formData: fd,
      });
      toast.success(editing ? 'Product updated' : 'Product added');
      onSaved();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={editing ? 'Edit product' : 'Add product'}>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Field label="Name" error={errors.name}>
          <input className="input" value={form.name} onChange={setField('name')} />
        </Field>

        <Field label="Description" error={errors.description}>
          <textarea className="input min-h-[96px]" value={form.description} onChange={setField('description')} />
        </Field>

        <Field label="Category">
          <select className="input" value={form.category} onChange={setField('category')}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (₹)" error={errors.price}>
            <input className="input" inputMode="decimal" value={form.price} onChange={setField('price')} />
          </Field>
          <Field label="Original price (₹, optional)" error={errors.originalPrice} hint="Shown struck through when higher than price.">
            <input className="input" inputMode="decimal" value={form.originalPrice} onChange={setField('originalPrice')} />
          </Field>
        </div>

        {isFashion && (
          <div className="space-y-5">
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium text-neutral-800">Clothing sizes</legend>
            <div className="flex flex-wrap gap-2">
              {SIZE_OPTIONS.map((s) => (
                <label
                  key={s}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${
                    sizes.includes(s) ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 text-neutral-800'
                  }`}
                >
                  <input type="checkbox" className="sr-only" checked={sizes.includes(s)} onChange={() => toggleSize(s)} />
                  {s}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium text-neutral-800">Shoe and sleeper sizes</legend>
            <div className="flex flex-wrap gap-2">
              {SHOE_SIZE_OPTIONS.map((s) => (
                <label
                  key={s}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${
                    sizes.includes(s) ? 'border-neutral-900 bg-neutral-900 text-white' : 'border-neutral-300 text-neutral-800'
                  }`}
                >
                  <input type="checkbox" className="sr-only" checked={sizes.includes(s)} onChange={() => toggleSize(s)} />
                  {s}
                </label>
              ))}
            </div>
          </fieldset>
          </div>
        )}

        <fieldset className="space-y-4">
          <legend className="mb-1 text-sm font-medium text-neutral-800">Colors and photos</legend>
          <p className="text-xs text-neutral-500">
            Each color can have up to {MAX_PHOTOS} photos. Customers see these photos when they pick that color.
          </p>

          {colors.map((c, index) => {
            const total = c.existing.length + c.newFiles.length;
            return (
              <div key={c.id} className="space-y-3 rounded-lg border border-neutral-200 p-4">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={c.hex}
                    onChange={(e) => updateColor(c.id, { hex: e.target.value })}
                    aria-label="Color swatch"
                    className="h-10 w-12 flex-shrink-0 cursor-pointer rounded border border-neutral-300 p-1"
                  />
                  <input
                    className="input"
                    placeholder="Color name, e.g. Red"
                    maxLength={30}
                    value={c.name}
                    onChange={(e) => updateColor(c.id, { name: e.target.value })}
                  />
                  {colors.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setColors((prev) => prev.filter((x) => x.id !== c.id))}
                      aria-label="Remove this color"
                      className="flex-shrink-0 rounded p-2 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {c.existing.map((img) => (
                    <div key={img.fileId} className="relative h-16 w-16 overflow-hidden rounded-md border border-neutral-200">
                      <img src={img.url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={() => updateColor(c.id, { existing: c.existing.filter((x) => x.fileId !== img.fileId) })}
                        className="absolute right-0.5 top-0.5 rounded-full bg-white/90 p-0.5 text-neutral-800 shadow"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                  {c.newFiles.map((file, i) => (
                    <FilePreview
                      key={`${file.name}-${i}`}
                      file={file}
                      onRemove={() => updateColor(c.id, { newFiles: c.newFiles.filter((_, j) => j !== i) })}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-neutral-500">{total} / {MAX_PHOTOS} photos</span>
                  {total < MAX_PHOTOS && (
                    <label className="btn-secondary cursor-pointer !py-1.5 text-xs">
                      <Plus size={14} /> Add photos
                      <input
                        type="file"
                        multiple
                        accept={ACCEPTED.join(',')}
                        className="sr-only"
                        onChange={(e) => {
                          addPhotos(c.id, e.target.files ?? []);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  )}
                </div>
                {index === colors.length - 1 && errors.colors && (
                  <p className="text-xs text-red-600">{errors.colors}</p>
                )}
              </div>
            );
          })}

          <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => setColors((prev) => [...prev, newColor()])}>
            <Plus size={16} /> Add another color
          </button>
        </fieldset>

        {serverError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}

        <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Add product'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
