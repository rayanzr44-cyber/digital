'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const ClientAuthContext = createContext({
  client: null,
  loading: true,
  authModalOpen: false,
  authModalMode: 'login',
  openAuthModal: () => {},
  closeAuthModal: () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshClient: async () => {},
});

export function ClientAuthProvider({ children }) {
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const refreshClient = useCallback(async () => {
    try {
      const res = await fetch('/api/client/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setClient(null);
        return null;
      }
      const data = await res.json();
      setClient(data?.client || null);
      return data?.client || null;
    } catch {
      setClient(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshClient();
  }, [refreshClient]);

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModalMode(mode === 'register' ? 'register' : 'login');
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await fetch('/api/client/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload?.error || 'Sign in failed');
    }
    setClient(payload.client);
    setAuthModalOpen(false);
    return payload.client;
  }, []);

  const register = useCallback(async (username, password) => {
    const res = await fetch('/api/client/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload?.error || 'Registration failed');
    }
    setClient(payload.client);
    setAuthModalOpen(false);
    return payload.client;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/client/auth/logout', { method: 'POST' });
    } finally {
      setClient(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      client,
      loading,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      refreshClient,
    }),
    [
      client,
      loading,
      authModalOpen,
      authModalMode,
      openAuthModal,
      closeAuthModal,
      login,
      register,
      logout,
      refreshClient,
    ]
  );

  return (
    <ClientAuthContext.Provider value={value}>
      {children}
    </ClientAuthContext.Provider>
  );
}

export function useClientAuth() {
  return useContext(ClientAuthContext);
}
