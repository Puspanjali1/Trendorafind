import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff } from 'lucide-react';
import Field from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { afterAuthPath, currentSellerSlug } from '../lib/referral.js';

const EMPTY = { name: '', email: '', mobileNumber: '', password: '', confirmPassword: '' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email';
  if (!/^[6-9]\d{9}$/.test(f.mobileNumber.trim())) e.mobileNumber = 'Enter a valid 10-digit mobile number';
  if (f.password.length < 8) e.password = 'Password must be at least 8 characters';
  if (f.confirmPassword !== f.password) e.confirmPassword = 'Passwords do not match';
  return e;
}

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = afterAuthPath(params.get('next'));

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState({ password: false, confirmPassword: false });
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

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
      await signup({
        name: form.name.trim(),
        email: form.email.trim(),
        mobileNumber: form.mobileNumber.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        referralSlug: currentSellerSlug(),
      });
      toast.success('Account created. Add your delivery address in your profile.');
      navigate(next, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const eyeButton = (key) => (
    <button
      type="button"
      onClick={() => setShow((s) => ({ ...s, [key]: !s[key] }))}
      aria-label={show[key] ? 'Hide password' : 'Show password'}
      className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-500 hover:text-neutral-900"
    >
      {show[key] ? <EyeOff size={18} /> : <Eye size={18} />}
    </button>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-4 inline-flex text-sm text-neutral-600 hover:text-neutral-900">← Back to homepage</Link>
        <div className="mb-6 flex flex-col items-center text-center">
          <Link to="/" aria-label="Back to shop">
            <img src="/logo.png" alt="Trendorafind" className="mb-4 h-14 w-auto" />
          </Link>
          <h1 className="text-xl font-semibold text-neutral-900">Create your account</h1>
          <p className="mt-1 text-sm text-neutral-600">You'll add your delivery address after signing up.</p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-6">
          <Field label="Full name" error={errors.name}>
            <input className="input" value={form.name} onChange={setField('name')} autoComplete="name" />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" className="input" value={form.email} onChange={setField('email')} autoComplete="email" />
          </Field>
          <Field label="Mobile number" error={errors.mobileNumber}>
            <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={setField('mobileNumber')} autoComplete="tel" />
          </Field>
          <Field label="Password" error={errors.password} hint="At least 8 characters.">
            <div className="relative">
              <input
                type={show.password ? 'text' : 'password'}
                className="input pr-10"
                value={form.password}
                onChange={setField('password')}
                autoComplete="new-password"
              />
              {eyeButton('password')}
            </div>
          </Field>
          <Field label="Confirm password" error={errors.confirmPassword}>
            <div className="relative">
              <input
                type={show.confirmPassword ? 'text' : 'password'}
                className="input pr-10"
                value={form.confirmPassword}
                onChange={setField('confirmPassword')}
                autoComplete="new-password"
              />
              {eyeButton('confirmPassword')}
            </div>
          </Field>

          {serverError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{serverError}</p>}

          <button type="submit" className="btn-primary w-full" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link
            to={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}
            className="font-medium text-neutral-900 underline underline-offset-2"
          >
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
