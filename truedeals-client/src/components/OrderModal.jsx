import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import VariantPicker from './VariantPicker.jsx';
import OrderSuccess from './OrderSuccess.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { variantError } from '../lib/variants.js';

const EMPTY_FORM = { customerName: '', mobileNumber: '', address: '', pincode: '' };

// Mirrors the server rules so the customer sees problems before submitting.
function validate(form, quantity) {
  const errors = {};
  if (form.customerName.trim().length < 2) errors.customerName = 'Enter your full name';
  if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim())) errors.mobileNumber = 'Enter a valid 10-digit mobile number';
  if (form.address.trim().length < 10) errors.address = 'Enter your full delivery address';
  if (!/^\d{6}$/.test(form.pincode.trim())) errors.pincode = 'Enter a valid 6-digit pincode';
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) errors.quantity = 'Quantity must be 1 to 10';
  return errors;
}

export default function OrderModal({ product, onClose, initialQuantity = 1, initialSize = '', initialColor = '', onPlaced }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [quantity, setQuantity] = useState(String(initialQuantity));
  const [size, setSize] = useState(initialSize);
  const [color, setColor] = useState(initialColor);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const qty = Number(quantity) || 0;
  const total = product.price * qty;

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = validate(form, qty);
    const variantMsg = variantError(product, size, color);
    if (variantMsg) found.variant = variantMsg;
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      const data = await api('/orders', {
        method: 'POST',
        body: {
          customerName: form.customerName.trim(),
          mobileNumber: form.mobileNumber.trim(),
          address: form.address.trim(),
          pincode: form.pincode.trim(),
          productId: product._id,
          quantity: qty,
          size,
          color,
        },
      });
      setResult(data);
      onPlaced?.(data);
    } catch (err) {
      setServerError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <Modal open onClose={onClose} title="Order placed">
        <OrderSuccess
          orderId={result.orderId}
          totalPrice={result.totalPrice}
          itemCount={result.itemCount}
          onClose={onClose}
        />
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title={`Order: ${product.name}`}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-3 rounded-md bg-neutral-50 p-3">
          <img src={product.imageUrl} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{product.name}</p>
            <p className="text-sm text-neutral-600">{formatINR(product.price)} each</p>
          </div>
        </div>

        <VariantPicker
          product={product}
          size={size}
          color={color}
          onSize={(s) => {
            setSize(s);
            setErrors((prev) => ({ ...prev, variant: undefined }));
          }}
          onColor={(c) => {
            setColor(c);
            setErrors((prev) => ({ ...prev, variant: undefined }));
          }}
          error={errors.variant}
        />

        <Field label="Full name" error={errors.customerName}>
          <input className="input" value={form.customerName} onChange={setField('customerName')} autoComplete="name" />
        </Field>

        <Field label="Mobile number" error={errors.mobileNumber} hint="Used to find your order when you track it.">
          <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={setField('mobileNumber')} autoComplete="tel" />
        </Field>

        <Field label="Delivery address" error={errors.address}>
          <textarea className="input min-h-[88px]" value={form.address} onChange={setField('address')} autoComplete="street-address" />
        </Field>

        <Field label="Pincode" error={errors.pincode}>
          <input className="input" inputMode="numeric" maxLength={6} value={form.pincode} onChange={setField('pincode')} autoComplete="postal-code" />
        </Field>

        <Field label="Quantity" error={errors.quantity}>
          <select className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>

        <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm text-neutral-600">Total</span>
          <span className="text-lg font-semibold">{formatINR(total)}</span>
        </div>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>
        )}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </form>
    </Modal>
  );
}
