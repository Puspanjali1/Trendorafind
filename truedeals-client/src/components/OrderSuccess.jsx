import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy } from 'lucide-react';
import { formatINR } from '../lib/format.js';

// Shows the order ID so the customer can keep it. Stays on screen until the customer closes it.
export default function OrderSuccess({ orderId, totalPrice, itemCount, onClose, closeLabel = 'Continue shopping' }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(orderId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-neutral-600">
        Thank you. Your order has been received. Keep this Order ID to track your order.
      </p>
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-5">
        <p className="text-xs uppercase tracking-wide text-neutral-500">Order ID</p>
        <p className="mt-1 break-all font-mono text-xl font-semibold text-neutral-900">{orderId}</p>
        <button type="button" onClick={copy} className="btn-secondary mt-3 !py-1.5 text-xs">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Copied' : 'Copy Order ID'}
        </button>
      </div>
      <p className="text-sm text-neutral-700">
        {itemCount} item{itemCount === 1 ? '' : 's'} · Total: <span className="font-semibold">{formatINR(totalPrice)}</span>
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to="/track" onClick={onClose} className="btn-primary">
          Track your order
        </Link>
        <button type="button" className="btn-secondary" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    </div>
  );
}
