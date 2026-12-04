const STYLES = {
  Requested: 'bg-amber-50 text-amber-800 ring-amber-200',
  Approved: 'bg-blue-50 text-blue-800 ring-blue-200',
  Rejected: 'bg-red-50 text-red-700 ring-red-200',
  Returned: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

export default function ReturnBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[status] || 'bg-neutral-100 text-neutral-700 ring-neutral-200'
      }`}
    >
      Return {status.toLowerCase()}
    </span>
  );
}
