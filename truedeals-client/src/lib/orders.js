// Order lines. Older orders stored one product in the summary fields, so fall back to those.
export function orderItems(order) {
  if (order.items?.length) return order.items;
  return [
    {
      productId: order.productId,
      productName: order.productName,
      productImage: order.productImage,
      quantity: order.quantity,
      priceAtPurchase: order.priceAtPurchase,
      size: '',
      color: '',
    },
  ];
}

// "Size M · Color Red" for display, or empty text when there are no options.
export function variantLabel(item) {
  return [item.size && `Size ${item.size}`, item.color && `Color ${item.color}`].filter(Boolean).join(' · ');
}
