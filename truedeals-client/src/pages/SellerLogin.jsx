import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Check, Eye, EyeOff } from 'lucide-react';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import { api } from '../lib/api.js';
import { shopPath } from '../lib/referral.js';

const EMPTY_REQUEST = { name: '', email: '', password: '', confirmPassword: '' };

// Eye button that shows or hides a password field.
function EyeToggle({ shown, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={shown ? 'Hide password' : 'Show password'}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-500 hover:text-neutral-900"
    >
      {shown ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );
}

export default function SellerLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [request, setRequest] = useState(EMPTY_REQUEST);
  const [showRequestPassword, setShowRequestPassword] = useState(false);
  const [showRequestConfirm, setShowRequestConfirm] = useState(false);
  const [requestErrors, setRequestErrors] = useState({});
  const [requestSending, setRequestSending] = useState(false);
  const [requestDone, setRequestDone] = useState('');

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password');
      return;
    }
    setSubmitting(true);
    try {
      await api('/seller/login', { method: 'POST', body: { email: form.email.trim(), password: form.password } });
      navigate('/seller', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function sendRequest(e) {
    e.preventDefault();
    const found = {};
    if (request.name.trim().length < 2) found.name = 'Enter your name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(request.email.trim())) found.email = 'Enter a valid email';
    if (request.password.length < 8) found.password = 'Password must be at least 8 characters';
    if (request.confirmPassword !== request.password) found.confirmPassword = 'Passwords do not match';
    setRequestErrors(found);
    if (Object.keys(found).length) return;

    setRequestSending(true);
    try {
      const data = await api('/seller-requests', {
        method: 'POST',
        body: {
          name: request.name.trim(),
          email: request.email.trim(),
          password: request.password,
          confirmPassword: request.confirmPassword,
        },
      });
      setRequestDone(data.message);
      setRequest(EMPTY_REQUEST);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRequestSending(false);
    }
  }

  function closeRequest() {
    setRequestOpen(false);
    setRequestDone('');
    setRequestErrors({});
    setShowRequestPassword(false);
    setShowRequestConfirm(false);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to={shopPath('/')} className="mb-4 inline-flex text-sm text-neutral-600 hover:text-neutral-900">← Back to homepage</Link>
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/logo.png" alt="Trendorafind" className="mb-4 h-14 w-auto" />
          <h1 className="text-xl font-semibold text-neutral-900">Seller login</h1>
          <p className="mt-1 text-sm text-neutral-600">Check your shop link, customers and orders.</p>
        </div>

        <form onSubmit={handleLogin} noValidate className="card space-y-4 p-6">
          <Field label="Email">
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
          </Field>
          <Field label="Password">
            <div className="relative">
              <input
                type={showLoginPassword ? 'text' : 'password'}
                className="input pr-10"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="current-password"
              />
              <EyeToggle shown={showLoginPassword} onToggle={() => setShowLoginPassword((s) => !s)} />
            </div>
          </Field>
          {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-neutral-600">Want to become a seller?</p>
          <button type="button" onClick={() => setRequestOpen(true)} className="mt-2 font-medium text-neutral-900 underline underline-offset-2">
            Send us a request
          </button>
        </div>
      </div>

      <Modal open={requestOpen} onClose={closeRequest} title="Want to become a seller?" maxWidth="max-w-md">
        {requestDone ? (
          <div className="flex flex-col items-center gap-5 py-2 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Check size={34} strokeWidth={2.5} />
            </span>
            <p className="text-sm text-neutral-800">{requestDone}</p>
            <button
              type="button"
              onClick={closeRequest}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              <Check size={16} /> Done
            </button>
          </div>
        ) : (
          <form onSubmit={sendRequest} noValidate className="space-y-4">
            <Field label="Your name" error={requestErrors.name}>
              <input className="input" value={request.name} onChange={(e) => setRequest({ ...request, name: e.target.value })} />
            </Field>
            <Field label="Email" error={requestErrors.email}>
              <input type="email" className="input" value={request.email} onChange={(e) => setRequest({ ...request, email: e.target.value })} />
            </Field>
            <Field label="Password" error={requestErrors.password} hint="You'll use this to log in once we accept your request. At least 8 characters.">
              <div className="relative">
                <input
                  type={showRequestPassword ? 'text' : 'password'}
                  className="input pr-10"
                  value={request.password}
                  onChange={(e) => setRequest({ ...request, password: e.target.value })}
                  autoComplete="new-password"
                />
                <EyeToggle shown={showRequestPassword} onToggle={() => setShowRequestPassword((s) => !s)} />
              </div>
            </Field>
            <Field label="Confirm password" error={requestErrors.confirmPassword}>
              <div className="relative">
                <input
                  type={showRequestConfirm ? 'text' : 'password'}
                  className="input pr-10"
                  value={request.confirmPassword}
                  onChange={(e) => setRequest({ ...request, confirmPassword: e.target.value })}
                  autoComplete="new-password"
                />
                <EyeToggle shown={showRequestConfirm} onToggle={() => setShowRequestConfirm((s) => !s)} />
              </div>
            </Field>
            <button type="submit" className="btn-primary w-full" disabled={requestSending}>
              {requestSending ? 'Sending…' : 'Submit request'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
