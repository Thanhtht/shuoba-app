import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AdminAccount, AdminApi } from '../lib/api.ts';

interface AuthState {
  /** `loading` while the stored session is checked, then `signedIn` or `signedOut`. */
  status: 'loading' | 'signedIn' | 'signedOut';
  account: AdminAccount | null;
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

  useEffect(() => {
    let cancelled = false;
    api
      .restoreSession()
      .then((restored) => {
        if (cancelled) return;
        setAccount(restored);
        setStatus(restored ? 'signedIn' : 'signedOut');
      })
      .catch(() => {
        if (!cancelled) setStatus('signedOut');
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  const login = useCallback(
    async (identifier: string, password: string) => {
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
    () => ({ status, account, login, logout, changePassword }),
    [status, account, login, logout, changePassword],
  );
  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  );
}
