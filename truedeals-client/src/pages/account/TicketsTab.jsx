import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import TicketBadge from '../../components/TicketBadge.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

// Help tickets: raise a question, then read the replies from the Trendorafind team in the thread below it.
export default function TicketsTab() {
  const [tickets, setTickets] = useState(null);
  const [form, setForm] = useState({ subject: '', message: '' });
  const [creating, setCreating] = useState(false);
  const [replies, setReplies] = useState({});
  const [sendingId, setSendingId] = useState(null);

  const load = useCallback(async () => {
    try {
      setTickets(await api('/account/tickets'));
    } catch (err) {
      toast.error(err.message);
      setTickets([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createTicket(e) {
    e.preventDefault();
    if (form.subject.trim().length < 3 || form.message.trim().length < 5) {
      toast.error('Add a short subject and describe your issue');
      return;
    }
    setCreating(true);
    try {
      await api('/account/tickets', {
        method: 'POST',
        body: { subject: form.subject.trim(), message: form.message.trim() },
      });
      toast.success('Ticket raised. We will reply here soon.');
      setForm({ subject: '', message: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  }

  async function sendReply(ticketId) {
    const message = (replies[ticketId] ?? '').trim();
    if (!message) return;
    setSendingId(ticketId);
    try {
      await api(`/account/tickets/${ticketId}/reply`, { method: 'POST', body: { message } });
      setReplies((r) => ({ ...r, [ticketId]: '' }));
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={createTicket} className="card space-y-4 p-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900">Raise a help ticket</h2>
          <p className="mt-1 text-sm text-neutral-600">Describe your problem. Our team's replies appear in the ticket below.</p>
        </div>
        <input
          className="input"
          placeholder="Subject, e.g. Wrong size delivered"
          maxLength={120}
          value={form.subject}
          onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
        />
        <textarea
          className="input min-h-[96px]"
          placeholder="Tell us more"
          maxLength={2000}
          value={form.message}
          onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
        />
        <button type="submit" className="btn-primary w-full sm:w-auto" disabled={creating}>
          {creating ? 'Submitting…' : 'Submit ticket'}
        </button>
      </form>

      {tickets === null && <p className="text-sm text-neutral-500">Loading tickets…</p>}

      {tickets && tickets.length === 0 && (
        <div className="card py-10 text-center">
          <p className="text-sm text-neutral-600">You have no tickets yet.</p>
        </div>
      )}

      {tickets?.map((t) => (
        <article key={t._id} className="card space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="break-words font-medium text-neutral-900">{t.subject}</p>
              <p className="text-xs text-neutral-500">Raised {formatDateTime(t.createdAt)}</p>
            </div>
            <TicketBadge status={t.status} />
          </div>

          <div className="space-y-3">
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
          </div>

          {t.status !== 'Closed' ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="input"
                placeholder="Add a follow-up message"
                maxLength={2000}
                value={replies[t._id] ?? ''}
                onChange={(e) => setReplies((r) => ({ ...r, [t._id]: e.target.value }))}
              />
              <button
                type="button"
                className="btn-secondary w-full sm:w-auto"
                onClick={() => sendReply(t._id)}
                disabled={sendingId === t._id}
              >
                Send
              </button>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">This ticket is closed. Raise a new ticket for further help.</p>
          )}
        </article>
      ))}
    </div>
  );
}
