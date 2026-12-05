import { Link } from 'react-router-dom';
import Modal from './Modal.jsx';

// Shown when a guest tries to order, track an order, or open their account.
// After logging in or signing up, the customer returns to nextPath.
export default function AuthRequiredModal({ open, onClose, message, nextPath = '/' }) {
  const next = encodeURIComponent(nextPath);
  return (
    <Modal open={open} onClose={onClose} title="Log in or sign up" maxWidth="max-w-md">
      <div className="space-y-5">
        <p className="text-sm text-neutral-700">{message}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to={`/login?next=${next}`} onClick={onClose} className="btn-primary w-full">
            Log in
          </Link>
          <Link to={`/signup?next=${next}`} onClick={onClose} className="btn-secondary w-full">
            Sign up
          </Link>
        </div>
      </div>
    </Modal>
  );
}
