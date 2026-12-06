import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import TicketBadge from '../../components/TicketBadge.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const TABS = [
  { key: '', label: 'All' },
  { key: 'Open', label: 'Open' },
  { key: 'Answered', label: 'Answered' },
  { key: 'Closed', label: 'Closed' },
];

export default function Tickets() {
  const [tickets, setTickets] = useState(null);
  const [tab, setTab] = useState('');
  const [replies, setReplies] = useState({});
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setTickets(null);
    try {
      setTickets(await api(`/admin/tickets${tab ? `?status=${tab}` : ''}`));
    } catch (err) {
      toast.error(err.message);
      setTickets([]);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  async function sendReply(ticket) {
    const message = (replies[ticket._id] ?? '').trim();
    if (!message) return;
    setBusyId(ticket._id);
    try {
      await api(`/admin/tickets/${ticket._id}/reply`, { method: 'POST', body: { message } });
      toast.success('Reply sent');
      setReplies((r) => ({ ...r, [ticket._id]: '' }));
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function setStatus(ticket, status) {
    setBusyId(ticket._id);
    try {
      await api(`/admin/tickets/${ticket._id}/status`, { method: 'PATCH', body: { status } });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Help tickets</h1>
        <p className="mt-1 text-sm text-neutral-600">Questions raised by customers. Replies appear in the customer's account.</p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key || 'all'}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tab === t.key ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tickets === null && <p className="text-sm text-neutral-500">Loading tickets…</p>}
      {tickets && tickets.length === 0 && (
        <div className="card py-16 text-center text-sm text-neutral-600">No tickets here.</div>
      )}

      <ul className="space-y-4">
        {tickets?.map((t) => (
          <li key={t._id} className="card space-y-4 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words font-medium text-neutral-900">{t.subject}</p>
                <p className="text-sm text-neutral-700">
                  {t.customerId?.name} · {t.customerId?.mobileNumber}
                </p>
                <p className="break-all text-xs text-neutral-500">{t.customerId?.email} · {formatDateTime(t.createdAt)}</p>
              </div>
              <TicketBadge status={t.status} />
            </div>

            <div className="space-y-2">
              {t.replies.map((r, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-3 text-sm ${r.by === 'admin' ? 'ml-6 bg-blue-50 text-blue-950' : 'mr-6 bg-neutral-100 text-neutral-800'}`}
                >
                  <p className="text-xs opacity-70">{r.by === 'admin' ? 'You (Trendorafind)' : 'Customer'} · {formatDateTime(r.createdAt)}</p>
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
                  value={replies[t._id] ?? ''}
                  onChange={(e) => setReplies((r) => ({ ...r, [t._id]: e.target.value }))}
                />
                <button
                  type="button"
                  className="btn-primary w-full sm:w-auto sm:self-end"
                  onClick={() => sendReply(t)}
                  disabled={busyId === t._id}
                >
                  Send reply
                </button>
              </div>
            ) : null}

            <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-3">
              {t.status !== 'Closed' ? (
                <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setStatus(t, 'Closed')} disabled={busyId === t._id}>
                  Close ticket
                </button>
              ) : (
                <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setStatus(t, 'Open')} disabled={busyId === t._id}>
                  Reopen ticket
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
