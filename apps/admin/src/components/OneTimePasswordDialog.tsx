import { useState } from 'react';
import { fill, vi } from '../i18n/vi.ts';
import type { CreatedAccount } from '../lib/api.ts';
import { Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/**
 * Shows the login details of a new account once (E01-REQ-25, BR-05). The password lives only in this component's
 * props: it is not written to storage, the query cache or the URL, and is gone when the parent drops it on close.
 */
export function OneTimePasswordDialog({
  account,
  onClose,
  title = vi.oneTimePassword.title,
  intro = vi.oneTimePassword.intro,
}: {
  account: CreatedAccount;
  onClose: () => void;
  title?: string;
  intro?: string;
}) {
  const [copied, setCopied] = useState(false);
  const shareText = fill(vi.oneTimePassword.shareText, {
    username: account.username,
    phone: account.phone ?? '',
    password: account.one_time_password,
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose} dismissable={false}>
      <p className="mb-5 text-admin-ink-secondary">{intro}</p>
      <dl className="grid grid-cols-[180px_1fr] gap-y-3 rounded-sm bg-admin-canvas p-4">
        <dt className="text-admin-ink-secondary">{vi.oneTimePassword.username}</dt>
        <dd className="font-medium">{account.username}</dd>
        <dt className="text-admin-ink-secondary">{vi.oneTimePassword.phone}</dt>
        <dd className="font-medium">{account.phone}</dd>
        <dt className="text-admin-ink-secondary">{vi.oneTimePassword.password}</dt>
        <dd data-testid="one-time-password" className="font-mono text-lg font-semibold tracking-wider">
          {account.one_time_password}
        </dd>
      </dl>
      <div className="mt-6 flex justify-end gap-3">
        <button type="button" className={secondaryButtonClass} onClick={copy}>
          {copied ? vi.oneTimePassword.copied : vi.oneTimePassword.copy}
        </button>
        <button type="button" className={primaryButtonClass} onClick={onClose}>
          {vi.oneTimePassword.close}
        </button>
      </div>
    </Modal>
  );
}
