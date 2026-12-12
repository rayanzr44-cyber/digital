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
  resendVerification: async () => {},
  logout: async () => {},
  refreshClient: async () => {},
});

async function safeParseJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export function ClientAuthProvider({ children }) {
  const [accountType, setAccountType] = useState(null);
  const [staffUser, setStaffUser] = useState(null);
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('login');

  const refreshClient = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });

      // On transient 500/503 server/DB cold-start errors, preserve current state instead of dropping session
      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          setAccountType(null);
          setStaffUser(null);
          setClient(null);
        }
        return null;
      }

      const data = await safeParseJson(res);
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

      if (data?.authenticated === false) {
        setAccountType(null);
        setStaffUser(null);
        setClient(null);
      }
      return null;
    } catch {
      // Network offline blip on mobile — do not wipe active in-memory session
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshClient();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshClient();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshClient]);

  const openAuthModal = useCallback((mode = 'login') => {
    setAuthModalMode(mode === 'register' ? 'register' : 'login');
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(async (identifier, password, locale = 'en') => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password, locale }),
    });
    const payload = await safeParseJson(res);
    if (!res.ok) {
      const authError = new Error(
        payload?.error || `Sign in failed (HTTP ${res.status})`
      );
      authError.code = payload?.code || null;
      authError.requiresVerification = Boolean(payload?.requiresVerification);
      authError.email = payload?.email || '';
      throw authError;
    }

    if (payload?.accountType === 'STAFF' && payload?.user) {
      setAccountType('STAFF');
      setStaffUser(payload.user);
      setClient(null);
      setAuthModalOpen(false);
      return payload;
    }

    setAccountType('CLIENT');
    setClient(payload?.client || null);
    setStaffUser(null);
    setAuthModalOpen(false);
    return payload;
  }, []);

  const register = useCallback(
    async (username, email, password, locale = 'en') => {
      const res = await fetch('/api/client/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, locale }),
      });
      const payload = await safeParseJson(res);
      if (!res.ok) {
        const regError = new Error(
          payload?.error || `Registration failed (HTTP ${res.status})`
        );
        regError.code = payload?.code || null;
        regError.requiresVerification = Boolean(payload?.requiresVerification);
        regError.email = payload?.email || email || '';
        throw regError;
      }

      if (payload?.requiresVerification) {
        return payload;
      }

      setAccountType('CLIENT');
      setClient(payload?.client || null);
      setStaffUser(null);
      setAuthModalOpen(false);
      return payload;
    },
    []
  );

  const resendVerification = useCallback(
    async (identifierOrEmail, locale = 'en') => {
      const trimmed = String(identifierOrEmail || '').trim();
      const bodyPayload = trimmed.includes('@')
        ? { email: trimmed, locale }
        : { identifier: trimmed, locale };

      const res = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const payload = await safeParseJson(res);
      if (!res.ok) {
        throw new Error(
          payload?.error || `Failed to resend email (HTTP ${res.status})`
        );
      }
      return payload;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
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
      resendVerification,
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
      resendVerification,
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
