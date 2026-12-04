const STEPS = ['Ordered', 'Confirmed', 'Shipped', 'Out for Delivery', 'Delivered'];

// Dots joined by a line. The line turns green up to the current stage.
export default function OrderTimeline({ status }) {
  if (status === 'Cancelled') {
    return <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">This order was cancelled.</p>;
  }

  const n = STEPS.length;
  const current = STEPS.indexOf(status);
  // Each dot sits in the centre of its column, so the line runs from the first
  // dot's centre to the last dot's centre.
  const edge = 50 / n; // % from each side to the first/last dot centre
  const span = 100 - 2 * edge;
  const fill = current > 0 ? (current / (n - 1)) * span : 0;

  return (
    <div className="relative">
      <div
        className="absolute top-[5px] h-[3px] rounded-full bg-neutral-200"
        style={{ left: `${edge}%`, right: `${edge}%` }}
      />
      <div
        className="absolute top-[5px] h-[3px] rounded-full bg-green-500 transition-all duration-500"
        style={{ left: `${edge}%`, width: `${fill}%` }}
      />

      <ol className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {STEPS.map((step, i) => {
          const done = i <= current;
          return (
            <li key={step} className="flex flex-col items-center gap-2 text-center">
              <span
                className={`relative z-10 h-3 w-3 rounded-full transition-colors duration-500 ${
                  done ? 'bg-green-500' : 'bg-neutral-300'
                }`}
                aria-hidden="true"
              />
              <span className={`text-[11px] leading-tight sm:text-sm ${done ? 'font-medium text-neutral-900' : 'text-neutral-500'}`}>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
