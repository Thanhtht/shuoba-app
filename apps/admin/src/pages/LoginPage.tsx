import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider.tsx';
import { Field, inputClass, primaryButtonClass } from '../components/Modal.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';

/** A-login (E01-REQ-20): username and password; learners are refused (E01-REQ-21). */
export function LoginPage() {
  const { status, login, sessionExpired } = useAuth();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  if (status === 'signedIn') return <Navigate to="/" replace />;
  const expired = sessionExpired || (location.state as { expired?: boolean } | null)?.expired;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(undefined);
    if (!username.trim() || !password) {
      setError(vi.login.required);
      return;
    }
    setBusy(true);
    try {
      await login(username.trim(), password);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={submit} noValidate className="w-full max-w-[420px] rounded-lg border-t-4 border-brand-red bg-surface p-8 shadow-[0_12px_32px_rgba(25,42,62,0.16)]">
        <div className="mb-3 flex items-center gap-3">
          <img src="/logo.png" alt="" width={40} height={40} className="rounded-full" />
          <span className="text-xl font-semibold text-brand-red">{vi.appName}</span>
        </div>
        <h1 className="mb-6 text-2xl font-semibold">{vi.login.title}</h1>
        {expired && <p role="status" className="mb-4 rounded-sm bg-status-warn-bg p-3 text-status-warn-ink">{vi.login.sessionExpired}</p>}
        <div className="space-y-4">
          <Field id="login-username" label={vi.login.username}>
            <input
              id="login-username"
              className={inputClass}
              value={username}
              autoComplete="username"
              autoCapitalize="none"
              onChange={(e) => setUsername(e.target.value)}
            />
          </Field>
          <Field id="login-password" label={vi.login.password}>
            <div className="relative">
              <input
                id="login-password"
                className={`${inputClass} pr-16`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-medium text-brand-red"
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? vi.login.hide : vi.login.show}
              </button>
            </div>
          </Field>
        </div>
        {error && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{error}</p>}
        <button type="submit" disabled={busy} className={`${primaryButtonClass} mt-6 w-full`}>
          {busy ? vi.login.submitting : vi.login.submit}
        </button>
      </form>
    </div>
  );
}
