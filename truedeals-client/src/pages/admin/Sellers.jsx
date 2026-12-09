import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Copy, Pencil, Trash2, X } from 'lucide-react';
import Modal from '../../components/Modal.jsx';
import Field from '../../components/Field.jsx';
import TicketBadge from '../../components/TicketBadge.jsx';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const EMPTY_NEW = { name: '', email: '', password: '' };

// Only the admin creates sellers. Each seller gets a random link code automatically.
export default function Sellers() {
  const [tab, setTab] = useState('sellers');
  const [sellers, setSellers] = useState(null);
  const [requests, setRequests] = useState(null);
  const [form, setForm] = useState(EMPTY_NEW);
  const [photo, setPhoto] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const photoRef = useRef(null);
  const [sellerTickets, setSellerTickets] = useState(null);
  const [ticketReplies, setTicketReplies] = useState({});
  const [deletingTicket, setDeletingTicket] = useState(null);
  const [deletingTicketBusy, setDeletingTicketBusy] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', password: '' });
  const [editPhoto, setEditPhoto] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const loadSellers = useCallback(async () => {
    try {
      setSellers(await api('/admin/sellers'));
    } catch (err) {
      toast.error(err.message);
      setSellers([]);
    }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      setRequests(await api('/admin/seller-requests'));
    } catch (err) {
      toast.error(err.message);
      setRequests([]);
    }
  }, []);

  const loadTickets = useCallback(async () => {
    try {
      setSellerTickets(await api('/admin/seller-tickets'));
    } catch (err) {
      toast.error(err.message);
      setSellerTickets([]);
    }
  }, []);

  useEffect(() => {
    loadSellers();
    loadRequests();
    loadTickets();
  }, [loadSellers, loadRequests, loadTickets]);

  // Accepting a request creates the seller straight away. Cancelling closes it.
  async function decideRequest(id, action) {
    try {
      await api(`/admin/seller-requests/${id}/${action}`, { method: 'PATCH' });
      toast.success(action === 'accept' ? 'Seller created' : 'Request cancelled');
      loadRequests();
      loadSellers();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function replyToTicket(ticket) {
    const message = (ticketReplies[ticket._id] ?? '').trim();
    if (!message) return;
    try {
      await api(`/admin/seller-tickets/${ticket._id}/reply`, { method: 'POST', body: { message } });
      toast.success('Reply sent. The seller will see a notification.');
      setTicketReplies((r) => ({ ...r, [ticket._id]: '' }));
      loadTickets();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDeleteTicket() {
    setDeletingTicketBusy(true);
    try {
      await api(`/admin/seller-tickets/${deletingTicket._id}`, { method: 'DELETE' });
      toast.success('Ticket deleted permanently');
      setDeletingTicket(null);
      loadTickets();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingTicketBusy(false);
    }
  }

  async function setTicketStatus(ticket, status) {
    try {
      await api(`/admin/seller-tickets/${ticket._id}/status`, { method: 'PATCH', body: { status } });
      loadTickets();
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  }

  function choosePhoto(e, setter) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Use a JPG, PNG, or WEBP photo');
    setter(file);
  }

  async function createSeller(e) {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter the seller name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) found.email = 'Enter a valid email';
    if (form.password.length < 8) found.password = 'Password must be at least 8 characters';
    setFormErrors(found);
    if (Object.keys(found).length) return;

    const fd = new FormData();
    fd.append('name', form.name.trim());
    fd.append('email', form.email.trim());
    fd.append('password', form.password);
    if (photo) fd.append('image', photo);

    setCreating(true);
    try {
      const created = await api('/admin/sellers', { method: 'POST', formData: fd });
      toast.success(`Seller created. Link: ${created.link}`);
      setForm(EMPTY_NEW);
      setPhoto(null);
      loadSellers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  function openEdit(s) {
    setEditing(s);
    setEditForm({ name: s.name, email: s.email, password: '' });
    setEditPhoto(null);
    setRemovePhoto(false);
  }

  async function saveEdit(e) {
    e.preventDefault();
    const fd = new FormData();
    fd.append('name', editForm.name.trim());
    fd.append('email', editForm.email.trim());
    if (editForm.password) fd.append('password', editForm.password);
    fd.append('removeImage', String(removePhoto));
    if (editPhoto) fd.append('image', editPhoto);

    setSaving(true);
    try {
      await api(`/admin/sellers/${editing._id}`, { method: 'PATCH', formData: fd });
      toast.success('Seller updated');
      setEditing(null);
      loadSellers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    setDeletingBusy(true);
    try {
      await api(`/admin/sellers/${deleting._id}`, { method: 'DELETE' });
      toast.success('Seller deleted. Their link no longer works.');
      setDeleting(null);
      loadSellers();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  async function updateRequest(id, action) {
    try {
      if (action === 'done') await api(`/admin/seller-requests/${id}`, { method: 'PATCH' });
      else await api(`/admin/seller-requests/${id}`, { method: 'DELETE' });
      loadRequests();
    } catch (err) {
      toast.error(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Sellers</h1>
        <p className="mt-1 text-sm text-neutral-600">Create sellers, track the customers they bring, and review requests from people who want to sell.</p>
      </div>

      <div className="flex gap-2" role="tablist">
        {[['sellers', 'Sellers'], ['requests', 'Requests'], ['tickets', 'Tickets']].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-md px-3 py-1.5 text-sm ${tab === key ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700 ring-1 ring-neutral-200'}`}
          >
            {label}
            {key === 'requests' && requests?.some((r) => r.status === 'New') && ' •'}
          </button>
        ))}
      </div>

      {tab === 'sellers' && (
        <>
          <form onSubmit={createSeller} noValidate className="card grid gap-4 p-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <h2 className="text-base font-semibold text-neutral-900">Create a seller</h2>
            </div>
            <Field label="Name" error={formErrors.name}>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Email" error={formErrors.email} hint="The seller logs in with this email.">
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
            <Field label="Password" error={formErrors.password} hint="Give this to the seller, at least 8 characters.">
              <input type="text" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="off" />
            </Field>
            <div className="space-y-2">
              <p className="text-sm font-medium text-neutral-800">Profile photo (optional)</p>
              <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => choosePhoto(e, setPhoto)} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:text-white" />
              {photo && <p className="text-xs text-neutral-500">{photo.name}</p>}
            </div>
            <div className="sm:col-span-2">
              <button type="submit" className="btn-primary w-full sm:w-auto" disabled={creating}>
                {creating ? 'Creating…' : 'Create seller'}
              </button>
            </div>
          </form>

          {sellers === null && <p className="text-sm text-neutral-500">Loading sellers…</p>}
          {sellers && sellers.length === 0 && <div className="card py-12 text-center text-sm text-neutral-600">No sellers yet.</div>}

          <ul className="space-y-4">
            {sellers?.map((s) => (
              <li key={s._id} className="card space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center overflow-hidden rounded-full bg-neutral-900 font-semibold text-white">
                    {s.avatarUrl ? <img src={s.avatarUrl} alt="" className="h-full w-full object-cover" /> : s.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium text-neutral-900">{s.name}</p>
                    <p className="break-all text-sm text-neutral-700">{s.email}</p>
                    <p className="text-xs text-neutral-500">Created {formatDateTime(s.createdAt)}</p>
                    <div className="mt-3 rounded-md bg-neutral-50 p-3 text-sm">
                      <p className="mb-2 text-xs font-semibold text-neutral-700">Payment details</p>
                      {s.payout?.upiId || s.payout?.accountNumber ? (
                        <dl className="grid gap-2 sm:grid-cols-2">
                          <div><dt className="text-xs text-neutral-500">UPI ID</dt><dd className="break-all">{s.payout?.upiId || '—'}</dd></div>
                          <div><dt className="text-xs text-neutral-500">Account holder</dt><dd>{s.payout?.accountHolderName || '—'}</dd></div>
                          <div><dt className="text-xs text-neutral-500">Account number</dt><dd>{s.payout?.accountNumber || '—'}</dd></div>
                          <div><dt className="text-xs text-neutral-500">IFSC</dt><dd>{s.payout?.ifsc || '—'}</dd></div>
                        </dl>
                      ) : (
                        <p className="text-neutral-500">Not added yet</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => openEdit(s)}>
                      <Pencil size={14} /> Edit
                    </button>
                    <button type="button" className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setDeleting(s)}>
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <input className="input text-xs" readOnly value={s.link} onFocus={(e) => e.target.select()} />
                  <button type="button" className="btn-secondary flex-shrink-0 !py-1.5 text-xs" onClick={() => copy(s.link)}>
                    <Copy size={14} /> Copy
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    ['Signed up', s.stats.signups],
                    ['Orders', s.stats.orders],
                    ['Delivered', s.stats.delivered],
                    ['Rejected', s.stats.rejected],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-md bg-neutral-50 p-3">
                      <p className="text-xs text-neutral-600">{label}</p>
                      <p className="mt-1 text-lg font-semibold text-neutral-900">{value}</p>
                    </div>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'requests' && (
        <>
          {requests === null && <p className="text-sm text-neutral-500">Loading requests…</p>}
          {requests && requests.length === 0 && <div className="card py-12 text-center text-sm text-neutral-600">No requests yet.</div>}
          <ul className="space-y-3">
            {requests?.map((r) => (
              <li key={r._id} className="card space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900">{r.name}</p>
                    <p className="break-all text-sm text-neutral-700">{r.email}</p>
                    <p className="text-xs text-neutral-500">{formatDateTime(r.createdAt)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    r.status === 'New' ? 'bg-amber-50 text-amber-800'
                    : r.status === 'Accepted' || r.status === 'Done' ? 'bg-emerald-50 text-emerald-800'
                    : 'bg-red-50 text-red-700'
                  }`}>
                    {r.status === 'Done' ? 'Accepted' : r.status}
                  </span>
                </div>
                {r.status === 'New' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button type="button" className="flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700" onClick={() => decideRequest(r._id, 'accept')}>
                      <Check size={15} /> Accept
                    </button>
                    <button type="button" className="flex items-center gap-2 rounded-md border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50" onClick={() => decideRequest(r._id, 'cancel')}>
                      <X size={15} /> Cancel request
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === 'tickets' && (
        <>
          {sellerTickets === null && <p className="text-sm text-neutral-500">Loading tickets…</p>}
          {sellerTickets && sellerTickets.length === 0 && <div className="card py-12 text-center text-sm text-neutral-600">No seller tickets yet.</div>}
          <ul className="space-y-4">
            {sellerTickets?.map((t) => (
              <li key={t._id} className="card space-y-4 p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-neutral-900">{t.subject}</p>
                    <p className="text-sm text-neutral-700">{t.sellerId?.name} · {t.sellerId?.email}</p>
                    <p className="text-xs text-neutral-500">{formatDateTime(t.createdAt)}</p>
                  </div>
                  <TicketBadge status={t.status} />
                </div>

                <div className="space-y-2">
                  {t.replies.map((r, i) => (
                    <div key={i} className={`rounded-lg p-3 text-sm ${r.by === 'admin' ? 'ml-6 bg-blue-50 text-blue-950' : 'mr-6 bg-neutral-100 text-neutral-800'}`}>
                      <p className="text-xs opacity-70">{r.by === 'admin' ? 'You (Trendorafind)' : 'Seller'} · {formatDateTime(r.createdAt)}</p>
                      <p className="mt-1 whitespace-pre-line break-words">{r.message}</p>
                    </div>
                  ))}
                </div>

                {t.status !== 'Closed' ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <textarea
                      className="input min-h-[60px]"
                      placeholder="Write your reply"
                      maxLength={2000}
                      value={ticketReplies[t._id] ?? ''}
                      onChange={(e) => setTicketReplies((r) => ({ ...r, [t._id]: e.target.value }))}
                    />
                    <button type="button" className="btn-primary w-full sm:w-auto sm:self-end" onClick={() => replyToTicket(t)}>Send reply</button>
                  </div>
                ) : null}

                <div className="flex gap-2 border-t border-neutral-200 pt-3">
                  {t.status !== 'Closed' ? (
                    <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setTicketStatus(t, 'Closed')}>Close ticket</button>
                  ) : (
                    <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setTicketStatus(t, 'Open')}>Reopen ticket</button>
                  )}
                  <button type="button" className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700" onClick={() => setDeletingTicket(t)}>
                    <Trash2 size={14} /> Delete ticket
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title="Edit seller" maxWidth="max-w-md">
        <form onSubmit={saveEdit} noValidate className="space-y-4">
          <Field label="Name">
            <input className="input" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
          </Field>
          <Field label="Email">
            <input type="email" className="input" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
          </Field>
          <Field label="New password (leave empty to keep)" hint="At least 8 characters.">
            <input type="text" className="input" value={editForm.password} onChange={(e) => setEditForm({ ...editForm, password: e.target.value })} autoComplete="off" />
          </Field>
          <div className="space-y-2">
            <p className="text-sm font-medium text-neutral-800">Profile photo</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { choosePhoto(e, setEditPhoto); setRemovePhoto(false); }} className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-neutral-900 file:px-3 file:py-2 file:text-sm file:text-white" />
            {editing?.avatarUrl && !removePhoto && !editPhoto && (
              <button type="button" className="text-xs text-red-600 underline" onClick={() => setRemovePhoto(true)}>Remove current photo</button>
            )}
          </div>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn-secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deletingTicket)}
        title="Delete this ticket?"
        message={`"${deletingTicket?.subject}" and its replies will be removed permanently. This cannot be undone.`}
        confirmLabel="Delete ticket"
        danger
        loading={deletingTicketBusy}
        onConfirm={confirmDeleteTicket}
        onClose={() => setDeletingTicket(null)}
      />

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this seller?"
        message={`${deleting?.name}'s link will stop working. Customers already signed up through it stay in your customer list, without a seller.`}
        confirmLabel="Delete seller"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
