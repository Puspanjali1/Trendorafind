import { Link } from 'react-router-dom';
import { formatINR } from '../lib/format.js';
import { shopPath } from '../lib/referral.js';

// Shown after an order is placed. Orders are tracked from the customer's profile page.
export default function OrderSuccess({ totalPrice, itemCount, onClose, closeLabel = 'Continue shopping' }) {
  return (
    <div className="space-y-4 text-center">
      <p className="text-sm text-neutral-600">
        Thank you. Your order has been received. You can follow its progress under My orders on your profile page.
      </p>
      <p className="text-sm text-neutral-700">
        {itemCount} item{itemCount === 1 ? '' : 's'} · Total: <span className="font-semibold">{formatINR(totalPrice)}</span>
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link to={shopPath('/account')} onClick={onClose} className="btn-primary">
          View my orders
        </Link>
        <button type="button" className="btn-secondary" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    </div>
  );
}
