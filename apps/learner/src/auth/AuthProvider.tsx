import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { track } from '@shuoba/shared';
import { ApiError, type LearnerAccount, type LearnerApi } from '../lib/api.ts';

interface AuthState {
  /**
   * `loading` while the stored session is checked; `mustSetPassword` while BR-04 applies (only S02 is reachable);
   * `offline` while a session is stored but the server cannot be reached (AD-41: never shown as signed out);
   * then `signedIn` or `signedOut`.
   */
  status: 'loading' | 'offline' | 'signedOut' | 'mustSetPassword' | 'signedIn';
  account: LearnerAccount | null;
  /** True when the password typed at login is still in memory, so S02 need not ask for it again. */
  hasCurrentPassword: boolean;
  /**
   * Set when the server ended this phone's session: `ended` for a login on another phone or a reset (E01-REQ-42),
   * `locked` when a teacher locked the account (E01-REQ-46). S01 shows the message until the next login try.
   */
  sessionNotice: 'ended' | 'locked' | null;
  login(identifier: string, password: string): Promise<void>;
  /** `currentPassword` may be omitted when `hasCurrentPassword` is true. */
  setPassword(newPassword: string, currentPassword?: string): Promise<void>;
  /** S10: replaces the password; the learner stays signed in (E01-REQ-17). */
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  /** S10: replaces the login phone number (E01-REQ-18, E01-REQ-19). */
  changePhone(phone: string): Promise<void>;
  /** Any code that meets a SESSION_ENDED error calls this; it returns the learner to S01 with the message. */
  reportSessionEnded(reason?: 'ended' | 'locked'): void;
  logout(): Promise<void>;
  /** "Thử lại" while `offline`: checks the stored session again. */
  retryRestore(): void;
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
  const [sessionNotice, setSessionNotice] = useState<AuthState['sessionNotice']>(null);

  const reportSessionEnded = useCallback((reason: 'ended' | 'locked' = 'ended') => {
    // The server ended this session (E01-REQ-10, E01-REQ-11): drop what is stored here and show S01 with the message.
    loginPassword.current = null;
    loginIdentifier.current = null;
    setHasCurrentPassword(false);
    void api.forgetSession();
    queryClient.clear();
    setAccount(null);
    setStatus('signedOut');
    setSessionNotice(reason);
  }, [api, queryClient]);

  // E01-REQ-42: a refused data request of any screen sends the learner back to S01.
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'error') return;
        const error: unknown = event.action.error;
        if (error instanceof ApiError && error.code === 'SESSION_ENDED') reportSessionEnded('ended');
        if (error instanceof ApiError && error.code === 'ACCOUNT_LOCKED') reportSessionEnded('locked');
      }),
    [queryClient, reportSessionEnded],
  );

  const [restoreRun, setRestoreRun] = useState(0);
  const retryRestore = useCallback(() => {
    setStatus('loading');
    setRestoreRun((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .restoreSession()
      .then((restored) => {
        if (cancelled) return;
        setAccount(restored);
        setStatus(statusOf(restored));
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        // AD-41: a network error never signs the learner out; the app shows "offline" and keeps the session.
        if (e instanceof ApiError && e.code === 'NETWORK') {
          setStatus('offline');
          return;
        }
        if (e instanceof ApiError && e.code === 'SESSION_ENDED') setSessionNotice('ended');
        if (e instanceof ApiError && e.code === 'ACCOUNT_LOCKED') setSessionNotice('locked');
        setStatus('signedOut');
      });
    return () => {
      cancelled = true;
    };
  }, [api, restoreRun]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      setSessionNotice(null);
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

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      if (!account) throw new ApiError('FORBIDDEN');
      try {
        await api.setPassword(currentPassword, newPassword);
      } catch (e) {
        if (e instanceof ApiError && e.code === 'SESSION_ENDED') reportSessionEnded('ended');
        if (e instanceof ApiError && e.code === 'ACCOUNT_LOCKED') reportSessionEnded('locked');
        throw e;
      }
      // As in S02: a password change can end the old session on the server, so sign in again with the new one.
      try {
        const refreshed = await api.login(account.username, newPassword);
        setAccount({ ...refreshed, must_set_password: false });
      } catch (e) {
        // The password changed but the old session is gone: send the learner to S01 (without the other-phone message).
        loginPassword.current = null;
        loginIdentifier.current = null;
        void api.forgetSession();
        queryClient.clear();
        setAccount(null);
        setStatus('signedOut');
        throw e;
      }
    },
    [api, account, queryClient, reportSessionEnded],
  );

  const changePhone = useCallback(
    async (phone: string) => {
      try {
        const stored = await api.changePhone(phone);
        setAccount((current) => (current ? { ...current, phone: stored } : current));
      } catch (e) {
        if (e instanceof ApiError && e.code === 'SESSION_ENDED') reportSessionEnded('ended');
        if (e instanceof ApiError && e.code === 'ACCOUNT_LOCKED') reportSessionEnded('locked');
        throw e;
      }
    },
    [api, reportSessionEnded],
  );

  const value = useMemo(
    () => ({
      status,
      account,
      hasCurrentPassword,
      sessionNotice,
      login,
      setPassword,
      changePassword,
      changePhone,
      reportSessionEnded,
      logout,
      retryRestore,
    }),
    [status, account, hasCurrentPassword, sessionNotice, login, setPassword, changePassword, changePhone, reportSessionEnded, logout, retryRestore],
  );
  return (
    <ApiContext.Provider value={api}>
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    </ApiContext.Provider>
  );
}
