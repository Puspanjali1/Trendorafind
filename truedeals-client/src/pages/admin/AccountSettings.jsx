import { useState } from 'react';
import toast from 'react-hot-toast';
import Field from '../../components/Field.jsx';
import { api } from '../../lib/api.js';

const EMPTY = { currentPassword: '', newEmail: '', newPassword: '', confirmPassword: '' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AccountSettings() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  function validate() {
    const found = {};
    if (!form.currentPassword) found.currentPassword = 'Enter your current password';

    const newEmail = form.newEmail.trim();
    if (!newEmail && !form.newPassword) {
      found.newEmail = 'Enter a new email, a new password, or both';
    }
    if (newEmail && !EMAIL_RE.test(newEmail)) found.newEmail = 'Enter a valid email';
    if (form.newPassword && form.newPassword.length < 12) {
      found.newPassword = 'Use at least 12 characters';
    }
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      found.confirmPassword = 'Passwords do not match';
    }
    return found;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const body = { currentPassword: form.currentPassword };
    if (form.newEmail.trim()) body.newEmail = form.newEmail.trim();
    if (form.newPassword) body.newPassword = form.newPassword;

    setSubmitting(true);
    try {
      const data = await api('/admin/account', { method: 'PATCH', body });
      toast.success(data.message);
      setForm(EMPTY);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card p-5">
      <h2 className="text-base font-semibold text-neutral-900">Account settings</h2>
      <p className="mt-1 text-sm text-neutral-600">
        Change your login email or password. Enter your current password to confirm.
        Use the new email the next time you log in.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Current password" error={errors.currentPassword}>
            <input
              type="password"
              className="input"
              value={form.currentPassword}
              onChange={setField('currentPassword')}
              autoComplete="current-password"
            />
          </Field>
        </div>

        <Field label="New email (optional)" error={errors.newEmail}>
          <input
            type="email"
            className="input"
            value={form.newEmail}
            onChange={setField('newEmail')}
            autoComplete="off"
          />
        </Field>

        <div className="hidden sm:block" />

        <Field label="New password (optional)" error={errors.newPassword} hint="At least 12 characters.">
          <input
            type="password"
            className="input"
            value={form.newPassword}
            onChange={setField('newPassword')}
            autoComplete="new-password"
          />
        </Field>

        <Field label="Confirm new password" error={errors.confirmPassword}>
          <input
            type="password"
            className="input"
            value={form.confirmPassword}
            onChange={setField('confirmPassword')}
            autoComplete="new-password"
          />
        </Field>

        {serverError && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
            {serverError}
          </p>
        )}

        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
