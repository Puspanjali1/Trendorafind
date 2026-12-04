// Returns a message when a required size or color hasn't been chosen, otherwise ''.
export function variantError(product, size, color) {
  if (product.sizes?.length && !size) return 'Please choose a size';
  if (product.colors?.length && !color) return 'Please choose a color';
  return '';
}
