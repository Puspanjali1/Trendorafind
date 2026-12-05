// Shared cookie settings. Production uses SameSite=None and Secure because the frontend
// and API run on different domains over HTTPS.
const isProd = process.env.NODE_ENV === 'production';

export const cookieBase = () => ({
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  path: '/',
});
