import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Trash2 } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const VALIDITY_OPTIONS = [
  { value: '1h', label: '1 hour' },
  { value: '5h', label: '5 hours' },
  { value: '15h', label: '15 hours' },
  { value: '24h', label: '24 hours' },
  { value: '1d', label: '1 day' },
  { value: '3d', label: '3 days' },
  { value: '7d', label: '7 days' },
  { value: '10d', label: '10 days' },
  { value: 'once', label: 'Use only once' },
];

const TABS = [
  { key: '', label: 'All' },
  { key: 'Active', label: 'Active' },
  { key: 'Expired', label: 'Expired' },
  { key: 'Used', label: 'Used' },
];

const STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Expired: 'bg-neutral-100 text-neutral-700 ring-neutral-300',
  Used: 'bg-amber-50 text-amber-800 ring-amber-200',
};

const validityLabel = (value) => VALIDITY_OPTIONS.find((o) => o.value === value)?.label ?? value;

// Shows the time left, or when the code ended.
function timingText(p) {
  if (p.singleUse) return p.status === 'Used' ? `Used on ${formatDateTime(p.lastUsedAt)}` : 'Works for one use only';
  return p.status === 'Expired' ? `Expired on ${formatDateTime(p.expiresAt)}` : `Expires ${formatDateTime(p.expiresAt)}`;
}

export default function PromoCodes() {
  const [codes, setCodes] = useState(null);
  const [tab, setTab] = useState('');
  const [form, setForm] = useState({ code: '', discount: '', validity: '24h' });
  const [errors, setErrors] = useState({});
  const [creating, setCreating] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ code: '', discount: '', validity: '24h' });
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setCodes(await api('/admin/promo-codes'));
    } catch (err) {
      toast.error(err.message);
      setCodes([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createCode(e) {
    e.preventDefault();
    const found = {};
    if (form.code.trim().length < 3) found.code = 'Promo code must be at least 3 characters';
    if (!/^\d+$/.test(String(form.discount)) || Number(form.discount) < 1) found.discount = 'Enter the discount in rupees, like 30';
    setErrors(found);
    if (Object.keys(found).length) return;

    setCreating(true);
    try {
      await api('/admin/promo-codes', {
        method: 'POST',
        body: { code: form.code.trim(), discount: Number(form.discount), validity: form.validity },
      });
      toast.success('Promo code created');
      setForm({ code: '', discount: '', validity: '24h' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  function openEdit(p) {
    setEditing(p);
    setEditForm({ code: p.code, discount: String(p.discountAmount), validity: p.validity });
  }

  async function saveEdit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/admin/promo-codes/${editing._id}`, {
        method: 'PATCH',
        body: { code: editForm.code.trim(), discount: Number(editForm.discount), validity: editForm.validity },
      });
      toast.success('Promo code updated. Its validity starts from now.');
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
      await api(`/admin/promo-codes/${deleting._id}`, { method: 'DELETE' });
      toast.success('Promo code deleted permanently');
      setDeleting(null);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  const visible = (codes ?? []).filter((p) => !tab || p.status === tab);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Promo codes</h1>
        <p className="mt-1 text-sm text-neutral-600">Create discount codes for the cart. Expired and used codes stay in this list until you delete them.</p>
      </div>

      <form onSubmit={createCode} noValidate className="card grid gap-4 p-5 sm:grid-cols-3">
        <div className="sm:col-span-3">
          <h2 className="text-base font-semibold text-neutral-900">Create a promo code</h2>
        </div>
        <Field label="Promo code" error={errors.code}>
          <input className="input uppercase" placeholder="e.g. WELCOME30" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
        </Field>
        <Field label="Discount (₹)" error={errors.discount}>
          <input className="input" inputMode="numeric" placeholder="e.g. 30" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value.replace(/\D/g, '') })} />
        </Field>
        <Field label="Valid for">
          <select className="input" value={form.validity} onChange={(e) => setForm({ ...form, validity: e.target.value })}>
            {VALIDITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </Field>
        <div className="sm:col-span-3">
          <button type="submit" className="btn-primary w-full sm:w-auto" disabled={creating}>
            {creating ? 'Creating…' : 'Create promo code'}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key || 'all'}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-sm ${tab === t.key ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {codes === null && <p className="text-sm text-neutral-500">Loading promo codes…</p>}
      {codes && visible.length === 0 && <div className="card py-12 text-center text-sm text-neutral-600">No promo codes here.</div>}

      <ul className="space-y-3">
        {visible.map((p) => (
          <li key={p._id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-base font-semibold text-neutral-900">{p.code}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[p.status]}`}>{p.status}</span>
              </div>
              <p className="mt-1 text-sm text-neutral-700">
                ₹{p.discountAmount} off · {validityLabel(p.validity)}
              </p>
              <p className="text-xs text-neutral-500">{timingText(p)} · Used {p.usedCount} {p.usedCount === 1 ? 'time' : 'times'}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => openEdit(p)}>
                <Pencil size={14} /> Edit
              </button>
              <button type="button" className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setDeleting(p)}>
                <Trash2 size={14} /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit promo code" maxWidth="max-w-md">
        <form onSubmit={saveEdit} className="space-y-4">
          <p className="text-xs text-neutral-500">Saving starts the validity period again from now, and a "use only once" code can be used again.</p>
          <Field label="Promo code">
            <input className="input uppercase" value={editForm.code} onChange={(e) => setEditForm({ ...editForm, code: e.target.value.toUpperCase() })} />
          </Field>
          <Field label="Discount (₹)">
            <input className="input" inputMode="numeric" value={editForm.discount} onChange={(e) => setEditForm({ ...editForm, discount: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Valid for">
            <select className="input" value={editForm.validity} onChange={(e) => setEditForm({ ...editForm, validity: e.target.value })}>
              {VALIDITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this promo code?"
        message={`${deleting?.code} will be removed from the database permanently. This cannot be undone.`}
        confirmLabel="Delete permanently"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
