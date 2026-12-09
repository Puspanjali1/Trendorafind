import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, Camera, Copy, LogOut, MessageSquarePlus } from 'lucide-react';
import Field from '../components/Field.jsx';
import Modal from '../components/Modal.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import OrderTimeline from '../components/OrderTimeline.jsx';
import PayoutForm from '../components/PayoutForm.jsx';
import TicketBadge from '../components/TicketBadge.jsx';
import { api } from '../lib/api.js';
import { formatDateTime, formatINR } from '../lib/format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// The seller's own portal: their link, stats, orders, tickets, and notifications.
export default function SellerDashboard() {
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [seller, setSeller] = useState(null);
  const [denied, setDenied] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [orders, setOrders] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [tickets, setTickets] = useState(null);
  const [openTicketId, setOpenTicketId] = useState(null);
  const [replyText, setReplyText] = useState({});
  const [raiseOpen, setRaiseOpen] = useState(false);
  const [raiseForm, setRaiseForm] = useState({ subject: '', message: '' });
  const [raising, setRaising] = useState(false);

  const [notifications, setNotifications] = useState({ unread: 0, items: [] });
  const [showNotifications, setShowNotifications] = useState(false);

  const loadOrders = useCallback(() => {
    api('/seller/orders').then(setOrders).catch(() => setOrders([]));
  }, []);

  const loadTickets = useCallback(() => {
    api('/seller/tickets').then(setTickets).catch(() => setTickets([]));
  }, []);

  const loadNotifications = useCallback(() => {
    api('/seller/notifications').then(setNotifications).catch(() => {});
  }, []);

  useEffect(() => {
    api('/seller/me')
      .then((data) => {
        setSeller(data);
        setForm({ name: data.name, email: data.email });
      })
      .catch(() => setDenied(true));
    loadOrders();
    loadTickets();
    loadNotifications();
    // Checks for new admin replies every minute.
    const timer = setInterval(loadNotifications, 60000);
    return () => clearInterval(timer);
  }, [loadOrders, loadTickets, loadNotifications]);

  if (denied) return <Navigate to="/seller/login" replace />;
  if (!seller) return <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">Loading…</div>;

  async function toggleNotifications() {
    const opening = !showNotifications;
    setShowNotifications(opening);
    if (opening && notifications.unread > 0) {
      // Opening the list marks everything as read, so the blue dot goes away.
      await api('/seller/notifications/read', { method: 'POST' }).catch(() => {});
      loadNotifications();
    }
  }

  function openTicketFromNotification(ticketId) {
    setShowNotifications(false);
    setOpenTicketId(ticketId);
    document.getElementById('seller-tickets')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function saveDetails(e) {
    e.preventDefault();
    const found = {};
    if (form.name.trim().length < 2) found.name = 'Enter your name';
    if (!EMAIL_RE.test(form.email.trim())) found.email = 'Enter a valid email';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const data = await api('/seller/profile', { method: 'PATCH', body: { name: form.name.trim(), email: form.email.trim() } });
      setSeller(data);
      toast.success('Details saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function uploadPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    setUploading(true);
    try {
      setSeller(await api('/seller/avatar', { method: 'POST', formData: fd }));
      toast.success('Profile photo updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(seller.link);
      toast.success('Your link is copied');
    } catch {
      toast.error('Could not copy. Select the link and copy it.');
    }
  }

  async function logout() {
    await api('/seller/logout', { method: 'POST' }).catch(() => {});
    navigate('/seller/login', { replace: true });
  }

  async function raiseTicket(e) {
    e.preventDefault();
    if (raiseForm.subject.trim().length < 3 || raiseForm.message.trim().length < 5) {
      toast.error('Add a short subject and describe your issue');
      return;
    }
    setRaising(true);
    try {
      await api('/seller/tickets', { method: 'POST', body: { subject: raiseForm.subject.trim(), message: raiseForm.message.trim() } });
      toast.success('Ticket raised. We will reply here soon.');
      setRaiseForm({ subject: '', message: '' });
      setRaiseOpen(false);
      loadTickets();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRaising(false);
    }
  }

  async function sendReply(ticket) {
    const message = (replyText[ticket._id] ?? '').trim();
    if (!message) return;
    try {
      await api(`/seller/tickets/${ticket._id}/reply`, { method: 'POST', body: { message } });
      setReplyText((r) => ({ ...r, [ticket._id]: '' }));
      loadTickets();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const stats = [
    { label: 'Signed up', value: seller.stats.signups },
    { label: 'Orders', value: seller.stats.orders },
    { label: 'Delivered', value: seller.stats.delivered },
    { label: 'Rejected', value: seller.stats.rejected },
  ];

  return (
    <div className="min-h-screen bg-neutral-50">
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
        {/* Header with notification bell */}
        <section className="card relative flex flex-col items-center gap-4 p-6 sm:flex-row">
          <button
            type="button"
            onClick={toggleNotifications}
            aria-label="Notifications"
            className="absolute right-4 top-4 rounded-full p-2 text-neutral-800 hover:bg-neutral-100"
          >
            <Bell size={22} />
            {notifications.unread > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-white" />}
          </button>

          <div className="relative">
            <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-neutral-900 text-3xl font-semibold text-white">
              {seller.avatarUrl ? <img src={seller.avatarUrl} alt="" className="h-full w-full object-cover" /> : seller.name.charAt(0).toUpperCase()}
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              aria-label="Change photo"
              className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-neutral-300 bg-white shadow hover:bg-neutral-50 disabled:opacity-60"
            >
              <Camera size={15} />
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} className="hidden" />
          </div>
          <div className="min-w-0 text-center sm:text-left">
            <p className="text-lg font-semibold text-neutral-900">{seller.name}</p>
            <p className="break-all text-sm text-neutral-600">{seller.email}</p>
            <button type="button" onClick={logout} className="mt-3 inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900">
              <LogOut size={15} /> Log out
            </button>
          </div>

          {showNotifications && (
            <div className="absolute right-4 top-14 z-20 w-72 overflow-hidden rounded-lg border border-neutral-200 bg-white text-left shadow-xl sm:w-80">
              <div className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">Notifications</div>
              {notifications.items.length === 0 && <p className="px-4 py-6 text-center text-sm text-neutral-500">No notifications in the last 2 days.</p>}
              <ul className="max-h-80 divide-y divide-neutral-100 overflow-y-auto">
                {notifications.items.map((n) => (
                  <li key={n._id}>
                    <button
                      type="button"
                      onClick={() => n.ticketId && openTicketFromNotification(n.ticketId)}
                      className="flex w-full gap-3 px-4 py-3 text-left hover:bg-neutral-50"
                    >
                      <span className={`mt-1.5 h-2 w-2 flex-shrink-0 rounded-full ${n.readAt ? 'bg-transparent' : 'bg-blue-600'}`} />
                      <span className="min-w-0">
                        <span className="block text-sm text-neutral-900">{n.message}</span>
                        <span className="text-xs text-neutral-500">{formatDateTime(n.createdAt)}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="border-t border-neutral-200 px-4 py-2 text-xs text-neutral-500">Notifications are removed after 2 days.</p>
            </div>
          )}
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="text-base font-semibold text-neutral-900">Your shop link</h2>
          <p className="text-sm text-neutral-600">Share this link. Everyone who opens it shops from the full store, and their signups and orders are counted for you.</p>
          <div className="flex gap-2">
            <input className="input text-sm" readOnly value={seller.link} onFocus={(e) => e.target.select()} />
            <button type="button" className="btn-primary flex-shrink-0" onClick={copyLink}>
              <Copy size={14} /> Copy your link
            </button>
          </div>
        </section>

        <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="card p-4">
              <p className="text-xs text-neutral-600">{s.label}</p>
              <p className="mt-2 text-2xl font-semibold text-neutral-900">{s.value}</p>
            </div>
          ))}
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="text-base font-semibold text-neutral-900">Orders from your link</h2>
          <p className="text-sm text-neutral-600">Tap an order to see its delivery status.</p>
          {orders === null && <p className="text-sm text-neutral-500">Loading orders…</p>}
          {orders && orders.length === 0 && <p className="text-sm text-neutral-600">No orders yet. Share your link to get started.</p>}
          <ul className="space-y-3">
            {orders?.map((o) => (
              <li key={o.orderId}>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(o)}
                  className="flex w-full gap-3 rounded-md border border-neutral-200 p-3 text-left hover:bg-neutral-50"
                >
                  <img src={o.productImage} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="break-words font-medium text-neutral-900">{o.productName}</p>
                    <p className="text-neutral-600">{o.customerName} · {o.quantity} × {formatINR(o.totalPrice)}</p>
                  </div>
                  <span className="self-start">
                    <StatusBadge status={o.status} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section id="seller-tickets" className="card space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-neutral-900">Help tickets</h2>
              <p className="text-sm text-neutral-600">Ask the Trendorafind team for help. Replies appear here.</p>
            </div>
            <button type="button" className="btn-primary" onClick={() => setRaiseOpen(true)}>
              <MessageSquarePlus size={16} /> Raise ticket
            </button>
          </div>

          {tickets === null && <p className="text-sm text-neutral-500">Loading tickets…</p>}
          {tickets && tickets.length === 0 && <p className="text-sm text-neutral-600">You have no tickets yet.</p>}

          <ul className="space-y-3">
            {tickets?.map((t) => {
              const open = openTicketId === t._id;
              return (
                <li key={t._id} className="rounded-lg border border-neutral-200 p-4">
                  <button type="button" onClick={() => setOpenTicketId(open ? null : t._id)} className="flex w-full items-start justify-between gap-3 text-left">
                    <span className="min-w-0">
                      <span className="block break-words font-medium text-neutral-900">{t.subject}</span>
                      <span className="text-xs text-neutral-500">{formatDateTime(t.createdAt)}</span>
                    </span>
                    <TicketBadge status={t.status} />
                  </button>

                  {open && (
                    <div className="mt-4 space-y-3">
                      {t.replies.map((r, i) =>
                        r.by === 'admin' ? (
                          <div key={i} className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                            <p className="text-xs font-semibold text-blue-900">Response from Trendorafind · {formatDateTime(r.createdAt)}</p>
                            <p className="mt-1 whitespace-pre-line break-words text-sm text-blue-950">{r.message}</p>
                          </div>
                        ) : (
                          <div key={i} className="ml-auto max-w-[85%] rounded-lg bg-neutral-100 p-3">
                            <p className="text-xs text-neutral-500">You · {formatDateTime(r.createdAt)}</p>
                            <p className="mt-1 whitespace-pre-line break-words text-sm text-neutral-800">{r.message}</p>
                          </div>
                        )
                      )}
                      {t.status !== 'Closed' ? (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            className="input"
                            placeholder="Add a follow-up message"
                            maxLength={2000}
                            value={replyText[t._id] ?? ''}
                            onChange={(e) => setReplyText((r) => ({ ...r, [t._id]: e.target.value }))}
                          />
                          <button type="button" className="btn-secondary w-full sm:w-auto" onClick={() => sendReply(t)}>Send</button>
                        </div>
                      ) : (
                        <p className="text-xs text-neutral-500">This ticket is closed. Raise a new ticket for further help.</p>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <PayoutForm seller={seller} onSaved={setSeller} />

        <form onSubmit={saveDetails} noValidate className="card grid gap-4 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <h2 className="text-base font-semibold text-neutral-900">Your details</h2>
          </div>
          <Field label="Name" error={errors.name}>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <Field label="Email" error={errors.email}>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={saving}>{saving ? 'Saving…' : 'Save details'}</button>
          </div>
        </form>
      </main>

      {/* Order detail: delivery status */}
      <Modal open={Boolean(selectedOrder)} onClose={() => setSelectedOrder(null)} title="Order details">
        {selectedOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-neutral-600">Current status</span>
              <StatusBadge status={selectedOrder.status} />
            </div>
            <OrderTimeline status={selectedOrder.status} />
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-neutral-500">Ordered</dt>
                <dd className="font-medium">{formatDateTime(selectedOrder.createdAt)}</dd>
              </div>
              {selectedOrder.confirmedAt && selectedOrder.status !== 'Cancelled' && (
                <div>
                  <dt className="text-neutral-500">Confirmed</dt>
                  <dd className="font-medium">{formatDateTime(selectedOrder.confirmedAt)}</dd>
                </div>
              )}
              {selectedOrder.deliveredAt && (
                <div>
                  <dt className="text-neutral-500">Delivered</dt>
                  <dd className="font-medium">{formatDateTime(selectedOrder.deliveredAt)}</dd>
                </div>
              )}
              {selectedOrder.status === 'Cancelled' && selectedOrder.cancelledAt && (
                <div>
                  <dt className="text-neutral-500">Cancelled</dt>
                  <dd className="font-medium">{formatDateTime(selectedOrder.cancelledAt)}</dd>
                </div>
              )}
              <div>
                <dt className="text-neutral-500">Customer</dt>
                <dd className="font-medium">{selectedOrder.customerName}</dd>
              </div>
              <div>
                <dt className="text-neutral-500">Total</dt>
                <dd className="font-medium">{formatINR(selectedOrder.totalPrice)}</dd>
              </div>
            </dl>
            <div className="flex gap-3 rounded-md border border-neutral-200 p-3">
              <img src={selectedOrder.productImage} alt="" className="h-14 w-14 flex-shrink-0 rounded object-cover" />
              <div className="min-w-0 text-sm">
                <p className="break-words font-medium text-neutral-900">{selectedOrder.productName}</p>
                <p className="text-neutral-600">Quantity: {selectedOrder.quantity}</p>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Raise a ticket */}
      <Modal open={raiseOpen} onClose={() => setRaiseOpen(false)} title="Raise a ticket" maxWidth="max-w-md">
        <form onSubmit={raiseTicket} noValidate className="space-y-4">
          <Field label="Subject">
            <input className="input" maxLength={120} value={raiseForm.subject} onChange={(e) => setRaiseForm({ ...raiseForm, subject: e.target.value })} />
          </Field>
          <Field label="Your message">
            <textarea className="input min-h-[120px]" maxLength={2000} value={raiseForm.message} onChange={(e) => setRaiseForm({ ...raiseForm, message: e.target.value })} />
          </Field>
          <button type="submit" className="btn-primary w-full" disabled={raising}>{raising ? 'Submitting…' : 'Submit ticket'}</button>
        </form>
      </Modal>
    </div>
  );
}
