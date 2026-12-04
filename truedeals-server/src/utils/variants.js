// Checks a chosen size and color against the product's options.
// Returns { error } when a required option is missing, otherwise the values to store.
export function resolveVariant(product, { size = '', color = '' } = {}) {
  const sizes = product.sizes ?? [];
  const colors = (product.colors ?? []).map((c) => c.name);

  if (sizes.length && !sizes.includes(size)) return { error: 'Please choose a size' };
  if (colors.length && !colors.includes(color)) return { error: 'Please choose a color' };

  return {
    size: sizes.length ? size : '',
    color: colors.length ? color : '',
  };
}
