import { useState, type FormEvent } from 'react';
import { validatePassword } from '@shuoba/shared';
import { useAuth } from '../auth/AuthProvider.tsx';
import { Field, PasswordInput, primaryButtonClass } from '../components/ui.tsx';
import { errorMessages, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';

/**
 * S02: the learner replaces the one-time password with a personal one (E01-REQ-09, BR-03, BR-04).
 * While `must_set_password` is true this is the only screen the app shows.
 */
export function SetPasswordPage() {
  const { hasCurrentPassword, setPassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(undefined);
    // The same rules run again on the server (`account-set-password`); checking here saves a round trip.
    const check = validatePassword(next, hasCurrentPassword ? {} : { oldPassword: current });
    if (!check.ok) {
      setError(errorMessages[check.code]);
      return;
    }
    if (next !== confirm) {
      setError(vi.setPassword.mismatch);
      return;
    }
    setBusy(true);
    try {
      await setPassword(next, hasCurrentPassword ? undefined : current);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col px-4 pb-8 pt-10">
      <form onSubmit={submit} noValidate className="flex flex-1 flex-col">
        <h1 className="mb-2 text-[22px] font-bold leading-[30px]">{vi.setPassword.title}</h1>
        <p className="mb-6 text-ink-secondary">{vi.setPassword.intro}</p>
        <div className="space-y-5">
          {!hasCurrentPassword && (
            <Field id="set-current" label={vi.setPassword.current}>
              <PasswordInput id="set-current" value={current} onChange={setCurrent} autoComplete="current-password" />
            </Field>
          )}
          <Field id="set-new" label={vi.setPassword.next}>
            <PasswordInput id="set-new" value={next} onChange={setNext} autoComplete="new-password" />
          </Field>
          <Field id="set-confirm" label={vi.setPassword.confirm}>
            <PasswordInput id="set-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
          </Field>
        </div>
        {error && (
          <p role="alert" className="mt-4 rounded-md bg-error-tint p-4 text-error-ink">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className={`${primaryButtonClass} mt-6`}>
          {busy ? vi.setPassword.submitting : vi.setPassword.submit}
        </button>
      </form>
    </main>
  );
}
