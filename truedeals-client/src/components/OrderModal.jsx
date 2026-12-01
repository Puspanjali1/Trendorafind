import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';

const EMPTY_FORM = { customerName: '', mobileNumber: '', address: '', quantity: '1' };

// Mirrors the server rules so the customer sees problems before submitting.
// The server still validates everything.
function validate(form) {
  const errors = {};
  if (form.customerName.trim().length < 2) errors.customerName = 'Enter your full name';
  if (!/^[6-9]\d{9}$/.test(form.mobileNumber.trim())) {
    errors.mobileNumber = 'Enter a valid 10-digit mobile number';
  }
  if (form.address.trim().length < 10) errors.address = 'Enter your full delivery address';
  const qty = Number(form.quantity);
  if (!Number.isInteger(qty) || qty < 1 || qty > 10) errors.quantity = 'Quantity must be 1 to 10';
  return errors;
}

export default function OrderModal({ product, onClose }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const quantity = Number(form.quantity) || 0;
  const total = product.price * quantity;

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = validate(form);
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
          productId: product._id,
          quantity: Number(form.quantity),
        },
      });
      setResult(data);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function copyOrderId() {
    try {
      await navigator.clipboard.writeText(result.orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  if (result) {
    return (
      <Modal open onClose={onClose} title="Order placed">
        <div className="space-y-4 text-center">
          <p className="text-sm text-neutral-600">
            Thank you. Your order has been received. Keep this Order ID to track your order.
          </p>
          <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-5">
            <p className="text-xs uppercase tracking-wide text-neutral-500">Order ID</p>
            <p className="mt-1 font-mono text-xl font-semibold text-neutral-900">{result.orderId}</p>
            <button type="button" onClick={copyOrderId} className="btn-secondary mt-3 !py-1.5 text-xs">
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy Order ID'}
            </button>
          </div>
          <p className="text-sm text-neutral-700">
            Total: <span className="font-semibold">{formatINR(result.totalPrice)}</span>
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link to="/track" onClick={onClose} className="btn-primary">Track your order</Link>
            <button type="button" className="btn-secondary" onClick={onClose}>Continue shopping</button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title={`Order: ${product.name}`}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="flex items-center gap-3 rounded-md bg-neutral-50 p-3">
          <img src={product.imageUrl} alt="" className="h-14 w-14 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{product.name}</p>
            <p className="text-sm text-neutral-600">{formatINR(product.price)} each</p>
          </div>
        </div>

        <Field label="Full name" error={errors.customerName}>
          <input className="input mt-0" value={form.customerName} onChange={setField('customerName')} autoComplete="name" />
        </Field>

        <Field label="Mobile number" error={errors.mobileNumber} hint="We use this to match your order when you track it.">
          <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={setField('mobileNumber')} autoComplete="tel" />
        </Field>

        <Field label="Delivery address" error={errors.address}>
          <textarea className="input min-h-[88px]" value={form.address} onChange={setField('address')} autoComplete="street-address" />
        </Field>

        <Field label="Quantity" error={errors.quantity}>
          <select className="input" value={form.quantity} onChange={setField('quantity')}>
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
