import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import i18n from '../i18n';
import { api, onUnauthorized, refreshSession, setAccessToken, type Session } from '../lib/api';
import { isStaff, type User } from '../lib/types';

interface AuthContextValue {
  user: User | null;
  status: 'loading' | 'authenticated' | 'anonymous';
  login: (email: string, password: string) => Promise<User>;
  startSession: (session: Session) => void;
  logout: () => Promise<void>;
  /** Clears the local session (e.g. after the account was deleted). */
  endSession: () => void;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthContextValue['status']>('loading');
  const queryClient = useQueryClient();

  const setUser = useCallback((u: User) => {
    setUserState(u);
    if (i18n.resolvedLanguage !== u.locale) void i18n.changeLanguage(u.locale);
  }, []);

  const startSession = useCallback(
    (session: Session) => {
      setAccessToken(session.accessToken);
      setUser(session.user);
      setStatus('authenticated');
    },
    [setUser],
  );

  const clear = useCallback(() => {
    setAccessToken(null);
    setUserState(null);
    setStatus('anonymous');
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    onUnauthorized(clear);
    let cancelled = false;
    void refreshSession().then((session) => {
      if (cancelled) return;
      if (session) startSession(session);
      else setStatus('anonymous');
    });
    return () => {
      cancelled = true;
    };
  }, [clear, startSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const session = await api.post<Session>('/auth/login', { email, password });
      startSession(session);
      return session.user;
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      clear();
    }
  }, [clear]);

  const value = useMemo(
    () => ({ user, status, login, startSession, logout, endSession: clear, setUser }),
    [user, status, login, startSession, logout, clear, setUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

export const homeFor = (user: User | null) => (isStaff(user?.role) ? '/admin' : '/today');
