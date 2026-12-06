import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Search, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const EMPTY = { name: '', email: '', mobileNumber: '', address: '', pincode: '' };

// Admin view of customer accounts. Admins can correct details or delete an account.
export default function Customers() {
  const [customers, setCustomers] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCustomers(await api(`/admin/customers${search ? `?search=${encodeURIComponent(search)}` : ''}`));
    } catch (err) {
      toast.error(err.message);
      setCustomers([]);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  function openEdit(c) {
    setEditing(c);
    setForm({
      name: c.name,
      email: c.email,
      mobileNumber: c.mobileNumber,
      address: c.address ?? '',
      pincode: c.pincode ?? '',
    });
    setErrors({});
  }

  function validate(f) {
    const e = {};
    if (f.name.trim().length < 2) e.name = 'Enter a name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email';
    if (!/^[6-9]\d{9}$/.test(f.mobileNumber.trim())) e.mobileNumber = 'Enter a valid 10-digit mobile number';
    if (f.pincode && !/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Enter a valid 6-digit pincode';
    return e;
  }

  async function save(e) {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    try {
      await api(`/admin/customers/${editing._id}`, {
        method: 'PATCH',
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          mobileNumber: form.mobileNumber.trim(),
          address: form.address.trim(),
          pincode: form.pincode.trim(),
        },
      });
      toast.success('Customer updated');
      setEditing(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDeletingBusy(true);
    try {
      await api(`/admin/customers/${deleting._id}`, { method: 'DELETE' });
      toast.success('Customer deleted');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Customers</h1>
        <p className="mt-1 text-sm text-neutral-600">Accounts created on the shop. You can update details or delete an account.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(searchInput.trim());
        }}
        className="flex gap-2"
      >
        <input
          className="input"
          placeholder="Search by name, email, or mobile"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />
        <button type="submit" className="btn-secondary flex-shrink-0" aria-label="Search">
          <Search size={16} />
        </button>
      </form>

      {customers === null && <p className="text-sm text-neutral-500">Loading customers…</p>}
      {customers && customers.length === 0 && (
        <div className="card py-16 text-center text-sm text-neutral-600">No customers found.</div>
      )}

      <ul className="space-y-3">
        {customers?.map((c) => (
          <li key={c._id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-900 font-semibold text-white">
              {c.avatarUrl ? <img src={c.avatarUrl} alt="" className="h-full w-full object-cover" /> : c.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="break-words font-medium text-neutral-900">{c.name}</p>
              <p className="break-all text-sm text-neutral-700">{c.email}</p>
              <p className="text-sm text-neutral-600">{c.mobileNumber}</p>
              {c.referredBy && <p className="text-xs font-medium text-blue-700">By Seller: {c.referredBy.name}</p>}
              <p className="break-words text-xs text-neutral-500">
                {c.address ? `${c.address}${c.pincode ? `, ${c.pincode}` : ''}` : 'No address yet'} · Joined {formatDateTime(c.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => openEdit(c)}>
                <Pencil size={14} /> Edit
              </button>
              <button type="button" className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setDeleting(c)}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit customer" maxWidth="max-w-md">
        <form onSubmit={save} noValidate className="space-y-4">
          <Field label="Name" error={errors.name}>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="Mobile number" error={errors.mobileNumber}>
            <input className="input" inputMode="numeric" maxLength={10} value={form.mobileNumber} onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })} />
          </Field>
          <Field label="Delivery address">
            <textarea className="input min-h-[80px]" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </Field>
          <Field label="Pincode" error={errors.pincode}>
            <input className="input" inputMode="numeric" maxLength={6} value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
          </Field>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this customer?"
        message={`${deleting?.name}'s account and help tickets will be removed. Their past orders stay in the Orders list.`}
        confirmLabel="Delete account"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
