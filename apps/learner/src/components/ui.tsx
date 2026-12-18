import { useEffect, useState, type ReactNode } from 'react';
import { vi } from '../i18n/vi.ts';

export const inputClass =
  'h-[52px] w-full rounded-md border border-neutral-200 bg-surface px-4 text-base text-ink focus:border-brand-red focus:outline-none';
export const primaryButtonClass =
  'inline-flex h-[52px] w-full items-center justify-center rounded-md bg-brand-red px-5 text-[17px] font-bold text-white disabled:opacity-60';

/** Labelled field with an inline error under it. */
export function Field({ id, label, error, children }: { id: string; label: string; error?: string | undefined; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-error-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password input with the "Hiện" / "Ẩn" toggle of the S01 mockup. */
export function PasswordInput({
  id,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        className={`${inputClass} pr-16`}
        type={shown ? 'text' : 'password'}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className="absolute right-4 top-1/2 min-h-11 -translate-y-1/2 text-sm font-semibold text-brand-red"
        onClick={() => setShown((v) => !v)}
      >
        {shown ? vi.common.hide : vi.common.show}
      </button>
    </div>
  );
}

/** Thin bar under the header while the phone has no connection (EXPERIENCE.md, "Offline"). */
export function OfflineBar() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  if (online) return null;
  return (
    <div role="status" className="bg-tint-yellow px-4 py-2 text-center text-sm">
      {vi.common.offline}
    </div>
  );
}
