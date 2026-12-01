const STEPS = ['Pending', 'Confirmed', 'Dispatched', 'Delivered'];

// Dots joined by a line. The line turns green up to the current step.
export default function OrderTimeline({ status }) {
  if (status === 'Cancelled') {
    return (
      <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
        This order was cancelled.
      </p>
    );
  }

  const current = STEPS.indexOf(status);
  // The line runs from the first dot's centre to the last dot's centre (12.5% to 87.5%, a 75% span).
  const fillPercent = current > 0 ? (current / (STEPS.length - 1)) * 75 : 0;

  return (
    <div className="relative">
      <div className="absolute left-[12.5%] right-[12.5%] top-[5px] h-[3px] rounded-full bg-neutral-200" />
      <div
        className="absolute left-[12.5%] top-[5px] h-[3px] rounded-full bg-green-500 transition-all duration-500"
        style={{ width: `${fillPercent}%` }}
      />

      <ol className="relative grid grid-cols-4">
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
              <span className={`text-xs sm:text-sm ${done ? 'font-medium text-neutral-900' : 'text-neutral-500'}`}>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
