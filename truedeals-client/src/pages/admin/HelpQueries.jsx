import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Trash2 } from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal.jsx';
import { api } from '../../lib/api.js';
import { formatDateTime } from '../../lib/format.js';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Unresolved' },
  { key: 'resolved', label: 'Resolved' },
];

export default function HelpQueries() {
  const [queries, setQueries] = useState(null);
  const [tab, setTab] = useState('open');
  const [deleting, setDeleting] = useState(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setQueries(await api('/admin/help'));
    } catch (err) {
      toast.error(err.message);
      setQueries([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(query) {
    try {
      await api(`/admin/help/${query._id}/resolve`, { method: 'PATCH' });
      toast.success('Marked as resolved');
      setQueries((list) => list.map((q) => (q._id === query._id ? { ...q, isResolved: true } : q)));
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function confirmDelete() {
    setDeletingBusy(true);
    try {
      await api(`/admin/help/${deleting._id}`, { method: 'DELETE' });
      toast.success('Query deleted');
      setQueries((list) => list.filter((q) => q._id !== deleting._id));
      setDeleting(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeletingBusy(false);
    }
  }

  const visible = (queries ?? []).filter((q) => {
    if (tab === 'open') return !q.isResolved;
    if (tab === 'resolved') return q.isResolved;
    return true;
  });

  const openCount = (queries ?? []).filter((q) => !q.isResolved).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Help queries</h1>
        <p className="mt-1 text-sm text-neutral-600">Questions customers sent from the Help form.</p>
      </div>

      <div className="flex gap-2" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-sm ${
              tab === t.key ? 'bg-neutral-900 text-white' : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {t.label}
            {t.key === 'open' && openCount > 0 && <span className="ml-1.5 opacity-80">({openCount})</span>}
          </button>
        ))}
      </div>

      {queries === null && <p className="text-sm text-neutral-500">Loading queries…</p>}

      {queries && visible.length === 0 && (
        <div className="card py-16 text-center">
          <p className="text-sm text-neutral-600">
            {tab === 'open' ? 'No unresolved queries. Nice work.' : 'No queries in this list.'}
          </p>
        </div>
      )}

      {queries && visible.length > 0 && (
        <ul className="space-y-3">
          {visible.map((query) => (
            <li key={query._id} className={`card p-4 ${query.isResolved ? 'opacity-70' : ''}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-neutral-900">
                    {query.customerName}
                    <span className="ml-2 text-sm font-normal text-neutral-500">{query.mobileNumber}</span>
                  </p>
                  <p className="text-xs text-neutral-500">{formatDateTime(query.createdAt)}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    query.isResolved ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {query.isResolved ? 'Resolved' : 'Unresolved'}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm text-neutral-800">{query.message}</p>

              <div className="mt-4 flex flex-wrap gap-2">
                {!query.isResolved && (
                  <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => resolve(query)}>
                    <Check size={14} /> Mark resolved
                  </button>
                )}
                <button
                  type="button"
                  className="btn-secondary !py-1.5 text-xs text-red-600 hover:text-red-700"
                  onClick={() => setDeleting(query)}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmModal
        open={Boolean(deleting)}
        title="Delete this query?"
        message="The query will be removed permanently."
        confirmLabel="Delete"
        danger
        loading={deletingBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}
