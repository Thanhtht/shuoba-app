import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/**
 * Asks the teacher to confirm an action and names its consequence (E01 "Confirmation"). `onConfirm` runs when the
 * teacher confirms; the dialog closes by itself when it resolves and shows the error text when it rejects.
 */
export function ConfirmDialog({
  title,
  body,
  confirmLabel = vi.confirm.yes,
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}: {
  title: string;
  body: string;
  confirmLabel?: string;
  confirmDisabled?: boolean;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  /** Extra input shown under the text (a date, a number, the username to retype). */
  children?: ReactNode;
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const first = panelRef.current?.querySelector<HTMLElement>('input, select');
    (first ?? panelRef.current?.querySelector<HTMLElement>('button'))?.focus();
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  async function confirm() {
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-admin-ink/30 p-6">
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-[460px] rounded-lg bg-surface p-6 shadow-[0_12px_32px_rgba(25,42,62,0.16)]"
      >
        <h3 id={titleId} className="text-lg font-semibold">
          {title}
        </h3>
        <p className="mt-2 text-admin-ink-secondary">{body}</p>
        {children && <div className="mt-4">{children}</div>}
        {error && (
          <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onCancel} disabled={busy}>
            {vi.common.cancel}
          </button>
          <button type="button" className={primaryButtonClass} onClick={() => void confirm()} disabled={busy || confirmDisabled}>
            {busy ? vi.common.saving : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
