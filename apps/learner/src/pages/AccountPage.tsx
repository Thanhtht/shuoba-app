import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { validatePassword, validatePhone } from '@shuoba/shared';
import { useAuth } from '../auth/AuthProvider.tsx';
import { Field, PasswordInput, inputClass, primaryButtonClass } from '../components/ui.tsx';
import { errorMessages, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-ink-secondary">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function PhoneForm() {
  const { changePhone } = useAuth();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string>();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(undefined);
    setDone(false);
    const check = validatePhone(phone);
    if (!check.ok) {
      setError(errorMessages[check.code]);
      return;
    }
    setBusy(true);
    try {
      await changePhone(phone);
      setPhone('');
      setDone(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <h2 className="text-lg font-semibold">{vi.account.phoneTitle}</h2>
      <Field id="account-phone" label={vi.account.phoneNew}>
        <input
          id="account-phone"
          className={inputClass}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </Field>
      <p className="text-sm text-ink-secondary">{vi.account.phoneHint}</p>
      {error && (
        <p role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          {error}
        </p>
      )}
      {done && <p role="status">{vi.account.phoneDone}</p>}
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? vi.account.saving : vi.account.phoneSubmit}
      </button>
    </form>
  );
}

function PasswordForm() {
  const { changePassword } = useAuth();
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
    // The same rules run again on the server (`account-set-password`).
    const check = validatePassword(next, { oldPassword: current });
    if (!check.ok) {
      setError(errorMessages[check.code]);
      return;
    }
    if (next !== confirm) {
      setError(vi.account.mismatch);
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
    <form onSubmit={submit} noValidate className="space-y-4">
      <h2 className="text-lg font-semibold">{vi.account.passwordTitle}</h2>
      <Field id="account-current" label={vi.account.passwordCurrent}>
        <PasswordInput id="account-current" value={current} onChange={setCurrent} autoComplete="current-password" />
      </Field>
      <Field id="account-new" label={vi.account.passwordNew}>
        <PasswordInput id="account-new" value={next} onChange={setNext} autoComplete="new-password" />
      </Field>
      <Field id="account-confirm" label={vi.account.passwordConfirm}>
        <PasswordInput id="account-confirm" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </Field>
      {error && (
        <p role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          {error}
        </p>
      )}
      {done && <p role="status">{vi.account.passwordDone}</p>}
      <button type="submit" disabled={busy} className={primaryButtonClass}>
        {busy ? vi.account.saving : vi.account.passwordSubmit}
      </button>
    </form>
  );
}

/** S10 Tài khoản: own details, change phone and password, log out (E01-REQ-17, E01-REQ-18, E01-REQ-19). */
export function AccountPage() {
  const { account, logout } = useAuth();
  if (!account) return null;
  return (
    <main className="mx-auto min-h-screen w-full max-w-[430px] space-y-8 px-4 pb-10 pt-6">
      <header>
        <Link to="/" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-red">
          {vi.account.back}
        </Link>
        <h1 className="text-[22px] font-bold leading-[30px]">{vi.account.title}</h1>
      </header>
      <dl className="space-y-3 rounded-lg bg-surface-muted p-4">
        <Detail label={vi.account.fullName} value={account.full_name} />
        <Detail label={vi.account.username} value={account.username} />
        <Detail label={vi.account.phone} value={account.phone ?? vi.account.noPhone} />
      </dl>
      <PhoneForm />
      <PasswordForm />
      <button type="button" onClick={() => void logout()} className="min-h-11 w-full text-base font-semibold text-brand-red">
        {vi.account.logout}
      </button>
    </main>
  );
}
