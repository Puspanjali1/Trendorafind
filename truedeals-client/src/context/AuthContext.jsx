import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

// Tracks whether a customer is logged in. The session lives in an HttpOnly cookie,
// so the browser never holds the token itself.
export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api('/auth/me')
      .then(setCustomer)
      .catch(() => setCustomer(null))
      .finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({
      customer,
      ready,
      isLoggedIn: Boolean(customer),
      login: async (email, password) => {
        const data = await api('/auth/login', { method: 'POST', body: { email, password } });
        setCustomer(data);
        return data;
      },
      signup: async (fields) => {
        const data = await api('/auth/signup', { method: 'POST', body: fields });
        setCustomer(data);
        return data;
      },
      logout: async () => {
        try {
          await api('/auth/logout', { method: 'POST' });
        } finally {
          setCustomer(null);
        }
      },
      // Called after the profile is edited, so the header and checkout show fresh details.
      updateCustomer: (data) => setCustomer(data),
    }),
    [customer, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
