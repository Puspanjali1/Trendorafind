import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import { api } from '../../lib/api.js';

const ACCEPTED = 'image/jpeg,image/png,image/webp';
const MAX_BYTES = 5 * 1024 * 1024;

// product is null when creating. When editing, the image is optional.
export default function ProductFormModal({ product, onClose, onSaved }) {
  const editing = Boolean(product);
  const [form, setForm] = useState({
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price?.toString() ?? '',
    originalPrice: product?.originalPrice?.toString() ?? '',
  });
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(product?.imageUrl ?? '');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Show a local preview of the chosen file, and free the object URL on change.
  useEffect(() => {
    if (!file) return undefined;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function handleFile(e) {
    const chosen = e.target.files?.[0];
    setServerError('');
    setErrors((prev) => ({ ...prev, image: undefined }));
    if (!chosen) {
      setFile(null);
      return;
    }
    if (!ACCEPTED.split(',').includes(chosen.type)) {
      setErrors((prev) => ({ ...prev, image: 'Use a JPG, PNG, or WEBP image' }));
      setFile(null);
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setErrors((prev) => ({ ...prev, image: 'Image must be 5 MB or smaller' }));
      setFile(null);
      return;
    }
    setFile(chosen);
  }

  function validate() {
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter a product name';
    if (form.description.trim().length < 5) found.description = 'Add a short description';
    const price = Number(form.price);
    if (form.price === '' || Number.isNaN(price) || price < 0) found.price = 'Enter a valid price';
    if (form.originalPrice !== '') {
      const original = Number(form.originalPrice);
      if (Number.isNaN(original) || original < 0) found.originalPrice = 'Enter a valid original price';
    }
    if (!editing && !file) found.image = 'Upload a product image';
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
    // An empty original price is sent so that editing can clear it. The server stores null.
    if (editing || form.originalPrice !== '') fd.append('originalPrice', form.originalPrice);
    if (file) fd.append('image', file);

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
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Product image" error={errors.image} hint="JPG, PNG, or WEBP, up to 5 MB.">
          <input type="file" accept={ACCEPTED} onChange={handleFile} className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:text-white hover:file:bg-neutral-800" />
        </Field>
        {previewUrl && (
          <img src={previewUrl} alt="Preview" className="h-40 w-40 rounded-md border border-neutral-200 object-cover" />
        )}

        <Field label="Name" error={errors.name}>
          <input className="input" value={form.name} onChange={setField('name')} />
        </Field>

        <Field label="Description" error={errors.description}>
          <textarea className="input min-h-[96px]" value={form.description} onChange={setField('description')} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price (₹)" error={errors.price}>
            <input className="input" inputMode="decimal" value={form.price} onChange={setField('price')} />
          </Field>
          <Field label="Original price (₹, optional)" error={errors.originalPrice} hint="Shown struck through when higher than price.">
            <input className="input" inputMode="decimal" value={form.originalPrice} onChange={setField('originalPrice')} />
          </Field>
        </div>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
        )}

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
