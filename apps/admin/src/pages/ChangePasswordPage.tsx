import { useState, type FormEvent } from 'react';
import { validatePassword } from '@shuoba/shared';
import { useAuth } from '../auth/AuthProvider.tsx';
import { Field, inputClass, primaryButtonClass } from '../components/Modal.tsx';
import { PageHeader } from '../components/page.tsx';
import { errorMessages, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';

/** The signed-in teacher or super_admin replaces their own password (BR-03, BR-04). */
export function ChangePasswordPage() {
  const { changePassword, account } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(undefined);
    setDone(false);
    if (!current) {
      setError(vi.changePassword.required);
      return;
    }
    // The same rules run again on the server (`account-set-password`).
    const check = validatePassword(next, { oldPassword: current });
    if (!check.ok) {
      setError(errorMessages[check.code]);
      return;
    }
    if (next !== confirm) {
      setError(vi.changePassword.mismatch);
      return;
    }
    setBusy(true);
    try {
      await changePassword(current, next);
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title={vi.changePassword.title} subtitle={account?.must_set_password ? vi.changePassword.firstLogin : vi.changePassword.subtitle} />
      <form onSubmit={submit} noValidate className="max-w-[520px] space-y-5 rounded-xs bg-surface p-8 shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
        <Field id="pw-current" label={vi.changePassword.current}>
          <input id="pw-current" type="password" autoComplete="current-password" className={inputClass} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field id="pw-next" label={vi.changePassword.next}>
          <input id="pw-next" type="password" autoComplete="new-password" className={inputClass} value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <Field id="pw-confirm" label={vi.changePassword.confirm}>
          <input id="pw-confirm" type="password" autoComplete="new-password" className={inputClass} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
        {error && (
          <p role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="rounded-md bg-status-ok-bg p-4 text-status-ok-ink">
            {vi.changePassword.done}
          </p>
        )}
        <button type="submit" disabled={busy} className={primaryButtonClass}>
          {busy ? vi.changePassword.submitting : vi.changePassword.submit}
        </button>
      </form>
    </div>
  );
}
