import { useState } from 'react';
import Modal from './Modal.jsx';
import Field from './Field.jsx';
import VariantPicker from './VariantPicker.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatINR } from '../lib/format.js';
import { variantError } from '../lib/variants.js';

// Asks for size, color, and quantity before adding a product to the cart.
export default function VariantModal({ product, onClose }) {
  const { addToCart } = useCart();
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const msg = variantError(product, size, color);
    if (msg) {
      setError(msg);
      return;
    }
    setBusy(true);
    const added = await addToCart(product, { quantity: Number(quantity), size, color });
    setBusy(false);
    if (added) onClose();
  }

  return (
    <Modal open onClose={onClose} title="Add to cart" maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-center gap-3 rounded-md bg-neutral-50 p-3">
          <img src={product.imageUrl} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{product.name}</p>
            <p className="text-sm text-neutral-600">{formatINR(product.price)}</p>
          </div>
        </div>

        <VariantPicker
          product={product}
          size={size}
          color={color}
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
          <select className="input" value={quantity} onChange={(e) => setQuantity(e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </Field>

        <button type="button" className="btn-primary w-full" onClick={submit} disabled={busy}>
          {busy ? 'Adding…' : 'Add to cart'}
        </button>
      </div>
    </Modal>
  );
}
