// Every product's colors in one consistent shape. Older products that only had a single
// image are treated as one color called "Standard".
export function normalizedColors(product) {
  if (product.colors?.length) {
    return product.colors.map((c) => ({
      name: c.name,
      hex: c.hex || '#000000',
      images: (c.images ?? []).map((img) => img.url).filter(Boolean),
    }));
  }
  if (product.imageUrl) {
    return [{ name: 'Standard', hex: '#000000', images: [product.imageUrl] }];
  }
  return [];
}

// Checks a chosen size and color against the product's options.
// Returns { error } when a required option is missing, otherwise the values to store.
export function resolveVariant(product, { size = '', color = '' } = {}) {
  const sizes = product.sizes ?? [];
  const colors = normalizedColors(product);

  if (sizes.length && !sizes.includes(size)) return { error: 'Please choose a size' };

  // With only one color there is nothing to choose.
  const chosen = colors.length === 1 ? colors[0] : colors.find((c) => c.name === color);
  if (colors.length > 1 && !chosen) return { error: 'Please choose a color' };

  return {
    size: sizes.length ? size : '',
    color: chosen?.name ?? '',
    image: chosen?.images[0] ?? product.imageUrl ?? '',
  };
}
