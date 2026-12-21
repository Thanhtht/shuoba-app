import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { track } from '@shuoba/shared';
import type { LearnerAccount, LearnerApi } from '../lib/api.ts';

interface AuthState {
  /**
   * `loading` while the stored session is checked; `mustSetPassword` while BR-04 applies (only S02 is reachable);
   * then `signedIn` or `signedOut`.
   */
  status: 'loading' | 'signedOut' | 'mustSetPassword' | 'signedIn';
  account: LearnerAccount | null;
  /** True when the password typed at login is still in memory, so S02 need not ask for it again. */
  hasCurrentPassword: boolean;
  login(identifier: string, password: string): Promise<void>;
  /** `currentPassword` may be omitted when `hasCurrentPassword` is true. */
  setPassword(newPassword: string, currentPassword?: string): Promise<void>;
  logout(): Promise<void>;
}

const ApiContext = createContext<LearnerApi | null>(null);
const AuthContext = createContext<AuthState | null>(null);

export function useApi(): LearnerApi {
  const api = useContext(ApiContext);
  if (!api) throw new Error('ApiProvider missing');
  return api;
}

export function useAuth(): AuthState {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('AuthProvider missing');
  return auth;
}

function statusOf(account: LearnerAccount | null): AuthState['status'] {
  if (!account) return 'signedOut';
  return account.must_set_password ? 'mustSetPassword' : 'signedIn';
}

export function AuthProvider({ api, children }: { api: LearnerApi; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<AuthState['status']>('loading');
  const [account, setAccount] = useState<LearnerAccount | null>(null);
  // The one-time password typed at login. Kept in memory only, never stored, dropped after S02 or logout.
  const loginPassword = useRef<string | null>(null);
  const loginIdentifier = useRef<string | null>(null);
  const [hasCurrentPassword, setHasCurrentPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .restoreSession()
      .then((restored) => {
        if (cancelled) return;
        setAccount(restored);
        setStatus(statusOf(restored));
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
      // E01-REQ-39: one event per successful login, with the account id only (no name, username or phone).
      track('login_succeeded', { account_id: signedIn.id });
      if (signedIn.must_set_password) {
        loginPassword.current = password;
        loginIdentifier.current = identifier;
        setHasCurrentPassword(true);
      }
      setAccount(signedIn);
      setStatus(statusOf(signedIn));
    },
    [api],
  );

  const setPassword = useCallback(
    async (newPassword: string, currentPassword?: string) => {
      const current = currentPassword ?? loginPassword.current;
      if (current === null) throw new Error('Current password missing');
      await api.setPassword(current, newPassword);
      // Changing the password can end the sessions of the account on the server, so sign in again with the
      // new password to get a fresh session before the app reads any data.
      const identifier = loginIdentifier.current;
      loginPassword.current = null;
      loginIdentifier.current = null;
      setHasCurrentPassword(false);
      if (!identifier) {
        // The page was reloaded after the first login, so the login name is unknown: end the session and
        // let the learner sign in again with the new password.
        await api.logout();
        queryClient.clear();
        setAccount(null);
        setStatus('signedOut');
        return;
      }
      const refreshed = await api.login(identifier, newPassword);
      setAccount({ ...refreshed, must_set_password: false });
      setStatus('signedIn');
    },
    [api, queryClient],
  );

  const logout = useCallback(async () => {
    await api.logout();
    loginPassword.current = null;
    loginIdentifier.current = null;
    setHasCurrentPassword(false);
    queryClient.clear();
    setAccount(null);
    setStatus('signedOut');
  }, [api, queryClient]);

  const value = useMemo(
    () => ({ status, account, hasCurrentPassword, login, setPassword, logout }),
    [status, account, hasCurrentPassword, login, setPassword, logout],
  );
  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  );
}
