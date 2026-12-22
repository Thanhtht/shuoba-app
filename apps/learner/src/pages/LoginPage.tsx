import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '../auth/AuthProvider.tsx';
import { Field, PasswordInput, inputClass, primaryButtonClass } from '../components/ui.tsx';
import { errorMessages, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';

/** S01: login by username or phone number (E01-REQ-05, E01-REQ-06). */
export function LoginPage() {
  const { status, login, sessionNotice } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  if (status === 'signedIn' || status === 'mustSetPassword') return <Navigate to="/" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(undefined);
    if (!identifier.trim() || !password) {
      setError(vi.login.required);
      return;
    }
    setBusy(true);
    try {
      await login(identifier.trim(), password);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-4 pb-8 pt-10">
      <div className="flex flex-col items-center">
        <img src="/logo.png" alt={vi.appName} width={96} height={96} className="rounded-full" />
        <p className="mt-3 text-sm font-medium text-ink-secondary">{vi.tagline}</p>
      </div>
      <form onSubmit={submit} noValidate className="mt-8 flex flex-1 flex-col">
        <h1 className="mb-6 text-[22px] font-bold leading-[30px]">{vi.login.title}</h1>
        <div className="space-y-5">
          <Field id="login-identifier" label={vi.login.identifier}>
            <input
              id="login-identifier"
              className={inputClass}
              value={identifier}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => setIdentifier(e.target.value)}
            />
          </Field>
          <Field id="login-password" label={vi.login.password}>
            <PasswordInput id="login-password" value={password} onChange={setPassword} autoComplete="current-password" />
          </Field>
        </div>
        <p className="mt-5 rounded-md bg-tint-yellow p-4">{vi.login.firstTimeHint}</p>
        {sessionNotice && !error && (
          <p role="alert" className="mt-4 rounded-md bg-error-tint p-4 text-error-ink">
            {sessionNotice === 'locked' ? errorMessages.ACCOUNT_LOCKED : errorMessages.SESSION_ENDED}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 rounded-md bg-error-tint p-4 text-error-ink">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${primaryButtonClass} mt-6`}>
          {busy ? vi.login.submitting : vi.login.submit}
        </button>
        <button
          type="button"
          aria-expanded={showForgot}
          onClick={() => setShowForgot((v) => !v)}
          className="mt-2 min-h-11 self-center text-base font-semibold text-brand-red underline"
        >
          {vi.login.forgot}
        </button>
        {showForgot && (
          <p role="status" className="mt-1 rounded-md bg-surface-muted p-4">
            {vi.login.forgotHelp}
          </p>
        )}
      </form>
    </main>
  );
}
