import mongoose from 'mongoose';
import Product from '../models/Product.js';
import { normalizedColors } from '../utils/variants.js';

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// GET /share/product/:id
// Shared links point here. Platforms like WhatsApp and Facebook read the meta tags below,
// which include the product photo, then the visitor is sent on to the product page.
export async function shareProduct(req, res) {
  const { id } = req.params;
  const clientUrl = (process.env.CLIENT_URL || '').replace(/\/$/, '');

  if (!mongoose.isValidObjectId(id)) {
    return res.redirect(302, clientUrl || '/');
  }
  const product = await Product.findById(id).lean();
  if (!product) {
    return res.redirect(302, clientUrl || '/');
  }

  const target = `${clientUrl}/product/${id}`;
  const image = normalizedColors(product)[0]?.images[0] ?? product.imageUrl ?? '';
  const title = `${product.name} - Rs ${product.price} | Truedeals`;
  const description = (product.description || 'Shop this product at Truedeals').slice(0, 200);
  const pageUrl = `${req.protocol}://${req.get('host')}${req.originalUrl}`;

  res
    .type('html')
    .send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta property="og:type" content="product" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:image" content="${esc(image)}" />
  <meta property="og:url" content="${esc(pageUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta http-equiv="refresh" content="0;url=${esc(target)}" />
</head>
<body>
  <p>Opening <a href="${esc(target)}">${esc(product.name)}</a>...</p>
  <script>location.replace(${JSON.stringify(target)});</script>
</body>
</html>`);
}
