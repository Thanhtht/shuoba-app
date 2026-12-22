import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, type AdminAccount, type AdminApi } from '../lib/api.ts';

interface AuthState {
  /** `loading` while the stored session is checked, then `signedIn` or `signedOut`. */
  status: 'loading' | 'signedIn' | 'signedOut';
  account: AdminAccount | null;
  /** True when the stored session ended (idle for 7 days or ended on the server): the login page says so (E01-REQ-22). */
  sessionExpired: boolean;
  login(identifier: string, password: string): Promise<void>;
  logout(): Promise<void>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
}

const ApiContext = createContext<AdminApi | null>(null);
const AuthContext = createContext<AuthState | null>(null);

export function useApi(): AdminApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('ApiProvider missing');
  return api;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider missing');
  return auth;
}

export function AuthProvider({ api, children }: { api: AdminApi; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const [account, setAccount] = useState<AdminAccount | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .restoreSession()
      .then((restored) => {
        if (cancelled) return;
        setAccount(restored);
        setStatus(restored ? 'signedIn' : 'signedOut');
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        if (e instanceof ApiError && e.code === 'SESSION_ENDED') setSessionExpired(true);
        setStatus('signedOut');
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  // E01-REQ-22: remember the last use while the teacher is signed in (at most once a minute).
  useEffect(() => {
    if (status !== 'signedIn') return;
    api.recordActivity();
    let last = Date.now();
    const onActivity = () => {
      if (Date.now() - last < 60_000) return;
      last = Date.now();
      api.recordActivity();
    };
    window.addEventListener('pointerdown', onActivity);
    window.addEventListener('keydown', onActivity);
    return () => {
      window.removeEventListener('pointerdown', onActivity);
      window.removeEventListener('keydown', onActivity);
    };
  }, [api, status]);

  // A lock, a reset or a newer login ends the session on the server. Check on a timer and when the tab gets focus,
  // so a locked account leaves the website within a minute instead of working until its token expires (E01-REQ-45).
  useEffect(() => {
    if (status !== 'signedIn') return;
    let stopped = false;
    const check = () => {
      api.verifySession().catch((e: unknown) => {
        if (stopped || !(e instanceof ApiError) || e.code !== 'SESSION_ENDED') return;
        queryClient.clear();
        setSessionExpired(true);
        setAccount(null);
        setStatus('signedOut');
      });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') check();
    };
    const timer = setInterval(check, 30_000);
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [api, status, queryClient]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      setSessionExpired(false);
      const signedIn = await api.login(identifier, password);
      setAccount(signedIn);
      setStatus('signedIn');
    },
    [api],
  );

  const logout = useCallback(async () => {
    await api.logout();
    queryClient.clear();
    setAccount(null);
    setStatus('signedOut');
  }, [api, queryClient]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      setAccount(await api.changePassword(currentPassword, newPassword));
    },
    [api],
  );

  const value = useMemo(
    () => ({ status, account, sessionExpired, login, logout, changePassword }),
    [status, account, sessionExpired, login, logout, changePassword],
  );
  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  );
}
