import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { validateUsername } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { errorMessages, vi } from '../i18n/vi.ts';
import { ApiError, type CreatedAccount } from '../lib/api.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/** E01-REQ-36: a super_admin creates a teacher account (full name and login name only). */
export function AdminFormDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (account: CreatedAccount) => void }) {
  const api = useApi();
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [errors, setErrors] = useState<{ fullName?: string; username?: string }>({});
  const [formError, setFormError] = useState<string>();

  const create = useMutation({
    mutationFn: (input: { full_name: string; username: string }) => api.createAdmin(input),
    onSuccess: onCreated,
    onError: (error) => {
      if (error instanceof ApiError && (error.code === 'USERNAME_TAKEN' || error.code === 'USERNAME_INVALID')) {
        setErrors({ username: errorMessages[error.code] });
      } else {
        setFormError(errorText(error));
      }
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const checked = validateUsername(username);
    const next = {
      fullName: fullName.trim() ? undefined : errorMessages.FULL_NAME_REQUIRED,
      username: checked.ok ? undefined : errorMessages[checked.code],
    };
    setErrors(next);
    if (next.fullName || next.username || !checked.ok) return;
    create.mutate({ full_name: fullName.trim(), username: checked.value });
  }

  return (
    <Modal title={vi.admins.form.title} onClose={onClose} dirty={fullName.trim() !== '' || username.trim() !== ''}>
      <form onSubmit={submit} noValidate>
        <div className="grid grid-cols-2 gap-4">
          <Field id="admin-full-name" label={vi.admins.form.fullName} error={errors.fullName}>
            <input
              id="admin-full-name"
              className={inputClass}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="off"
              aria-invalid={errors.fullName ? true : undefined}
            />
          </Field>
          <Field id="admin-username" label={vi.admins.form.username} error={errors.username}>
            <input
              id="admin-username"
              className={inputClass}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="off"
              aria-invalid={errors.username ? true : undefined}
            />
          </Field>
        </div>
        <p className="mt-3 text-xs text-admin-ink-secondary">{vi.admins.form.usernameHint}</p>
        {formError && (
          <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
            {formError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={create.isPending}>
            {create.isPending ? vi.common.saving : vi.admins.form.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
