const STYLES = {
  Open: 'bg-amber-50 text-amber-800 ring-amber-200',
  Answered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Closed: 'bg-neutral-100 text-neutral-700 ring-neutral-300',
};

export default function TicketBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[status] || STYLES.Open
      }`}
    >
      {status}
    </span>
  );
}
