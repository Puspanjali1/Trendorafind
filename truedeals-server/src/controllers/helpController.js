import HelpQuery from '../models/HelpQuery.js';

// POST /api/help (public)
export async function create(req, res) {
  await HelpQuery.create(req.validated);
  res.status(201).json({ message: 'Your question has been submitted. We will get back to you soon.' });
}

// GET /api/admin/help
export async function listAdmin(req, res) {
  const queries = await HelpQuery.find().sort({ createdAt: -1 }).lean();
  res.json(queries);
}

// PATCH /api/admin/help/:id/resolve
export async function resolve(req, res) {
  const query = await HelpQuery.findByIdAndUpdate(
    req.params.id,
    { isResolved: true },
    { new: true }
  );
  if (!query) {
    return res.status(404).json({ message: 'Query not found' });
  }
  res.json(query);
}

// DELETE /api/admin/help/:id
export async function remove(req, res) {
  const query = await HelpQuery.findByIdAndDelete(req.params.id);
  if (!query) {
    return res.status(404).json({ message: 'Query not found' });
  }
  res.status(204).end();
}
