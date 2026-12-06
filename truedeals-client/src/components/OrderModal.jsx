import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import VariantPicker from './VariantPicker.jsx';
import OrderSuccess from './OrderSuccess.jsx';
import AuthRequiredModal from './AuthRequiredModal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';
import { variantError } from '../lib/variants.js';
import { currentReferral, currentSellerSlug } from '../lib/referral.js';

// Order flow: guests are asked to log in or sign up. Customers without a complete profile are
// sent to their profile. Everyone else confirms the order using the details saved on their account.
export default function OrderModal({ product, onClose, initialQuantity = 1, initialSize = '', initialColor = '', onPlaced }) {
  const { customer, ready } = useAuth();
  const location = useLocation();
  const [size, setSize] = useState(initialSize);
  const [color, setColor] = useState(initialColor);
  const [quantity, setQuantity] = useState(initialQuantity);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const effectiveColor = product.colors?.length === 1 ? product.colors[0].name : color;
  const nextPath = location.pathname + location.search;

  if (!ready) return null;

  if (!customer) {
    return (
      <AuthRequiredModal
        open
        onClose={onClose}
        nextPath={nextPath}
        message="Log in or sign up to place your order. Your delivery details are saved to your account."
      />
    );
  }

  if (!customer.profileComplete) {
    return (
      <Modal open onClose={onClose} title="Complete your profile" maxWidth="max-w-md">
        <div className="space-y-5">
          <p className="text-sm text-neutral-700">
            Add your mobile number, delivery address, and pincode in your profile before placing an order.
          </p>
          <Link to="/account" onClick={onClose} className="btn-primary w-full">
            Go to my profile
          </Link>
        </div>
      </Modal>
    );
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

  async function placeOrder() {
    const msg = variantError(product, size, effectiveColor);
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const data = await api('/orders', {
        method: 'POST',
        body: {
          productId: product._id,
          quantity: Number(quantity),
          size,
          color: effectiveColor,
          referralSlug: currentSellerSlug(),
        },
      });
      setResult(data);
      onPlaced?.(data);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Order: ${product.name}`}>
      <div className="space-y-5">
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
          color={effectiveColor}
          onSize={(s) => {
            setSize(s);
            setError('');
          }}
          onColor={(c) => {
            setColor(c);
            setError('');
          }}
          error={error}
        />

        <Field label="Quantity">
          <select className="input" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>

        <div className="rounded-md border border-neutral-200 p-4 text-sm">
          <div className="flex items-center justify-between">
            <p className="font-medium text-neutral-900">Delivering to</p>
            <Link to="/account" onClick={onClose} className="text-xs text-neutral-600 underline underline-offset-2">
              Change in profile
            </Link>
          </div>
          <p className="mt-2 text-neutral-800">{customer.name} · {customer.mobileNumber}</p>
          <p className="text-neutral-600">{customer.address}, {customer.pincode}</p>
        </div>

        <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm text-neutral-600">Total</span>
          <span className="text-lg font-semibold">{formatINR(product.price * Number(quantity))}</span>
        </div>

        <button type="button" className="btn-primary w-full" onClick={placeOrder} disabled={submitting}>
          {submitting ? 'Placing order…' : 'Place order'}
        </button>
      </div>
    </Modal>
  );
}
