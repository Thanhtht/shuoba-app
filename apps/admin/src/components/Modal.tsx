import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { vi } from '../i18n/vi.ts';

// Focus (mockup Admin-form): the label turns red (see Field) and a red line sits under the box.
export const inputClass =
  'h-11 w-full rounded-md border border-admin-field-border bg-surface px-3 text-[15px] text-admin-ink focus:outline-none focus:shadow-[0_2px_0_0_var(--color-brand-red)]';
/** Drop-down with the quiet chevron of the mockup instead of the browser arrow. */
export const selectClass = `${inputClass} appearance-none pr-10 select-chevron`;
export const primaryButtonClass =
  'inline-flex h-[42px] items-center justify-center rounded-xs bg-brand-red px-5 font-medium text-white shadow-[0_4px_10px_rgba(200,22,29,0.24)] disabled:opacity-60';
export const secondaryButtonClass =
  'inline-flex h-[42px] items-center justify-center rounded-xs border border-admin-divider bg-surface px-5 font-medium text-admin-ink-table disabled:opacity-60';

/** Centered admin modal (EXPERIENCE.md, "Admin modal"). Escape or Huỷ with unsaved changes asks first. */
export function Modal({
  title,
  onClose,
  dirty = false,
  dismissable = true,
  children,
}: {
  title: string;
  onClose: () => void;
  dirty?: boolean;
  /** False for the one-time password dialog: only its own button closes it. */
  dismissable?: boolean;
  children: ReactNode;
}) {
  const titleId = useId();
  const [confirming, setConfirming] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  function requestClose() {
    if (!dismissable) return;
    if (dirty) setConfirming(true);
    else onClose();
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') requestClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  useEffect(() => {
    const first = panelRef.current?.querySelector<HTMLElement>('input, select, button');
    first?.focus();
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-admin-ink/30 p-6">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="mt-10 w-full max-w-[800px] rounded-lg border-t-4 border-brand-red bg-surface shadow-[0_12px_32px_rgba(25,42,62,0.16)]"
      >
        <div className="flex items-center justify-between border-b border-admin-divider px-8 py-5">
          <h2 id={titleId} className="text-2xl font-semibold">
            {title}
          </h2>
          {dismissable && (
            <button type="button" aria-label={vi.common.close} onClick={requestClose} className="text-2xl leading-none text-admin-ink-secondary">
              ×
            </button>
          )}
        </div>
        <div className="px-8 py-6">{children}</div>
      </div>
      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-admin-ink/30">
          <div role="alertdialog" aria-modal="true" aria-labelledby={`${titleId}-c`} className="w-[420px] rounded-lg bg-surface p-6 shadow-[0_12px_32px_rgba(25,42,62,0.16)]">
            <h3 id={`${titleId}-c`} className="text-lg font-semibold">
              {vi.common.discardTitle}
            </h3>
            <p className="mt-2 text-admin-ink-secondary">{vi.common.discardBody}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" className={secondaryButtonClass} onClick={() => setConfirming(false)}>
                {vi.common.keepEditing}
              </button>
              <button type="button" className={primaryButtonClass} onClick={onClose}>
                {vi.common.discardConfirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Labelled field with an inline error under it (EXPERIENCE.md, "Error" state). */
export function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string | undefined;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="group">
      <label htmlFor={id} className="mb-1 block text-xs font-medium text-admin-ink-secondary group-focus-within:text-brand-red">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-error-ink">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1 text-xs text-admin-ink-secondary">{hint}</p>
      )}
    </div>
  );
}
