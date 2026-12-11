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
  accountType: null, // 'STAFF' | 'CLIENT' | null
  role: null,
  staffUser: null,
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
  const [accountType, setAccountType] = useState(null);
  const [staffUser, setStaffUser] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const refreshClient = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) {
        setAccountType(null);
        setStaffUser(null);
        setClient(null);
        return null;
      }
      const data = await res.json();
      if (data?.accountType === 'STAFF' && data?.user) {
        setAccountType('STAFF');
        setStaffUser(data.user);
        setClient(null);
        return data.user;
      }
      if (data?.accountType === 'CLIENT' && data?.client) {
        setAccountType('CLIENT');
        setClient(data.client);
        setStaffUser(null);
        return data.client;
      }
      setAccountType(null);
      setStaffUser(null);
      setClient(null);
      return null;
    } catch {
      setAccountType(null);
      setStaffUser(null);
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

  const login = useCallback(async (identifier, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload?.error || 'Sign in failed');
    }

    if (payload.accountType === 'STAFF' && payload.user) {
      setAccountType('STAFF');
      setStaffUser(payload.user);
      setClient(null);
      setAuthModalOpen(false);
      return payload;
    }

    setAccountType('CLIENT');
    setClient(payload.client || null);
    setStaffUser(null);
    setAuthModalOpen(false);
    return payload;
  }, []);

  const register = useCallback(async (username, password) => {
    const res = await fetch('/api/client/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload?.error || 'Registration failed');
    }
    setAccountType('CLIENT');
    setClient(payload.client || null);
    setStaffUser(null);
    setAuthModalOpen(false);
    return payload;
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setAccountType(null);
      setStaffUser(null);
      setClient(null);
    }
  }, []);

  const role = staffUser?.role || (client ? 'CLIENT' : null);

  const value = useMemo(
    () => ({
      accountType,
      role,
      staffUser,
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
      accountType,
      role,
      staffUser,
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
