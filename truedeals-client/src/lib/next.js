// Only allows redirects to pages inside this site, so the login link can't send people elsewhere.
export function safeNext(value, fallback = '/account') {
  if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
    return value;
  }
  return fallback;
}
