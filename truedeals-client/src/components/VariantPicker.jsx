// Size chips and color swatches. Only shows the options a product actually has.
export default function VariantPicker({ product, size, color, onSize, onColor, error }) {
  const hasSizes = product.sizes?.length > 0;
  const hasColors = product.colors?.length > 0;
  if (!hasSizes && !hasColors) return null;

  return (
    <div className="space-y-4">
      {hasSizes && (
        <div>
          <p className="mb-2 text-sm font-medium text-neutral-800">Size</p>
          <div className="flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={size === s}
                onClick={() => onSize(s)}
                className={`min-w-[44px] rounded-md border px-3 py-1.5 text-sm transition ${
                  size === s
                    ? 'border-neutral-900 bg-neutral-900 text-white'
                    : 'border-neutral-300 text-neutral-800 hover:border-neutral-900'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {hasColors && (
        <div>
          <p className="mb-2 text-sm font-medium text-neutral-800">
            Color{color ? `: ${color}` : ''}
          </p>
          <div className="flex flex-wrap gap-3">
            {product.colors.map((c) => (
              <button
                key={c.name}
                type="button"
                title={c.name}
                aria-label={c.name}
                aria-pressed={color === c.name}
                onClick={() => onColor(c.name)}
                className={`h-9 w-9 rounded-full border-2 transition ${
                  color === c.name
                    ? 'border-neutral-900 ring-2 ring-neutral-900 ring-offset-2'
                    : 'border-neutral-300 hover:border-neutral-500'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
