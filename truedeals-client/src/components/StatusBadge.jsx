const STYLES = {
  Ordered: 'bg-amber-50 text-amber-800 ring-amber-200',
  Confirmed: 'bg-sky-50 text-sky-800 ring-sky-200',
  Shipped: 'bg-blue-50 text-blue-800 ring-blue-200',
  'Out for Delivery': 'bg-violet-50 text-violet-800 ring-violet-200',
  Delivered: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Cancelled: 'bg-red-50 text-red-700 ring-red-300 line-through',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        STYLES[status] || 'bg-neutral-100 text-neutral-700 ring-neutral-200'
      }`}
    >
      {status}
    </span>
  );
}
