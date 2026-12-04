// Empty in development (Vite proxy). Set VITE_API_BASE_URL for split deployments.
const BASE = import.meta.env.VITE_API_BASE_URL || '';

// Paths that handle 401 themselves and should not trigger the global redirect.
const NO_REDIRECT = ['/admin/me', '/admin/login'];

export async function api(path, { method = 'GET', body, formData, headers: extraHeaders = {} } = {}) {
  const options = { method, credentials: 'include', headers: { ...extraHeaders } };

  if (formData) {
    options.body = formData;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, options);
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/admin') && !NO_REDIRECT.includes(path)) {
      window.location.assign('/admin/login');
    }
    const error = new Error(data?.message || 'Something went wrong. Please try again.');
    error.status = res.status;
    throw error;
  }

  return data;
}
