import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Sends guests to the login page and remembers where they were going.
export default function RequireCustomer({ children }) {
  const { customer, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">Loading…</div>;
  }
  if (!customer) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  return children;
}
