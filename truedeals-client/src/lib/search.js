// True when the product matches the search text in its name, description, or category.
// Missing fields are treated as empty, so older products never crash the search.
export function matchesQuery(product, query) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [product.name, product.description, product.category].some((value) =>
    String(value ?? '').toLowerCase().includes(q)
  );
}
