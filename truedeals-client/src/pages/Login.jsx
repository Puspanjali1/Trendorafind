import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { afterAuthPath } from '../lib/referral.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = afterAuthPath(params.get('next'));

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Enter your email and password');
      return;
    }
    setSubmitting(true);
    try {
      await login(form.email.trim(), form.password);
      toast.success('Welcome back');
      navigate(next, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-4 inline-flex text-sm text-neutral-600 hover:text-neutral-900">← Back to homepage</Link>
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" aria-label="Back to shop">
            <img src="/logo.png" alt="Trendorafind" className="mb-4 h-14 w-auto" />
          </Link>
          <h1 className="text-xl font-semibold text-neutral-900">Log in</h1>
          <p className="mt-1 text-sm text-neutral-600">Log in to order, track, and manage your orders.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-6">
          <Field label="Email">
            <input type="email" className="input" value={form.email} onChange={setField('email')} autoComplete="email" />
          </Field>

          <Field label="Password">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                className="input pr-10"
                value={form.password}
                onChange={setField('password')}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-500 hover:text-neutral-900"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>

          {error && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          New to Trendorafind?{' '}
          <Link to={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-neutral-900 underline underline-offset-2">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
