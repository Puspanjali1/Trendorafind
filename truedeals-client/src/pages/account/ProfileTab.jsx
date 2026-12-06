import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { shopPath } from '../../lib/referral.js';
import { Camera, LogOut } from 'lucide-react';
import Field from '../../components/Field.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../lib/api.js';

const MAX_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter your name';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email';
  if (!/^[6-9]\d{9}$/.test(f.mobileNumber.trim())) e.mobileNumber = 'Enter a valid 10-digit mobile number';
  if (f.address.trim().length < 10) e.address = 'Enter your full delivery address';
  if (!/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Enter a valid 6-digit pincode';
  return e;
}

export default function ProfileTab() {
  const { customer, updateCustomer, logout } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: customer.name,
    email: customer.email,
    mobileNumber: customer.mobileNumber,
    address: customer.address ?? '',
    pincode: customer.pincode ?? '',
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const setField = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  // Leave this page first, so the account page doesn't redirect to login, then log out.
  async function handleLogout() {
    navigate(shopPath('/'), { replace: true });
    await logout();
  }

  async function uploadPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Use a JPG, PNG, or WEBP photo');
    if (file.size > MAX_BYTES) return toast.error('Photo must be 5 MB or smaller');

    const fd = new FormData();
    fd.append('avatar', file);
    setUploading(true);
    try {
      updateCustomer(await api('/account/avatar', { method: 'POST', formData: fd }));
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function save(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const data = await api('/account/profile', {
        method: 'PATCH',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          mobileNumber: form.mobileNumber.trim(),
          address: form.address.trim(),
          pincode: form.pincode.trim(),
        },
      });
      updateCustomer(data);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {!customer.profileComplete && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Add your mobile number, delivery address, and pincode below to start ordering.
        </div>
      )}

      <section className="card flex flex-col items-center gap-4 p-6 sm:flex-row">
        <div className="relative">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-3xl font-semibold text-white">
            {customer.avatarUrl ? (
              <img src={customer.avatarUrl} alt="Profile" className="h-full w-full object-cover" />
            ) : (
              customer.name.charAt(0).toUpperCase()
            )}
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            aria-label="Change profile photo"
            className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-800 shadow hover:bg-neutral-50 disabled:opacity-60"
          >
            <Camera size={15} />
          </button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} className="hidden" />
        </div>
        <div className="text-center sm:text-left">
          <p className="text-lg font-semibold text-neutral-900">{customer.name}</p>
          <p className="text-sm text-neutral-600">{customer.email}</p>
          <p className="mt-2 text-xs text-neutral-500">{uploading ? 'Uploading photo…' : 'Tap the camera to add or change your photo.'}</p>
        </div>
      </section>

      <form onSubmit={save} noValidate className="card grid gap-4 p-6 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Full name" error={errors.name}>
            <input className="input" value={form.name} onChange={setField('name')} autoComplete="name" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Email" error={errors.email}>
            <input type="email" className="input" value={form.email} onChange={setField('email')} autoComplete="email" />
          </Field>
        </div>
        <Field label="Mobile number" error={errors.mobileNumber}>
          <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={setField('mobileNumber')} autoComplete="tel" />
        </Field>
        <Field label="Pincode" error={errors.pincode}>
          <input className="input" inputMode="numeric" maxLength={6} value={form.pincode} onChange={setField('pincode')} autoComplete="postal-code" />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Delivery address" error={errors.address}>
            <textarea className="input min-h-[96px]" value={form.address} onChange={setField('address')} autoComplete="street-address" />
          </Field>
        </div>
        <div className="sm:col-span-2 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
          >
            <LogOut size={16} /> Log out
          </button>
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
