import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { validatePhone, validateUsername, type ErrorCode } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, formatDate, errorMessages, vi } from '../i18n/vi.ts';
import { ApiError, type CreatedAccount } from '../lib/api.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, selectClass, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

type FieldName = 'fullName' | 'phone' | 'username' | 'cohort';
type Errors = Partial<Record<FieldName, string>>;

const FIELD_IDS: Record<FieldName, string> = {
  fullName: 'learner-full-name',
  phone: 'learner-phone',
  username: 'learner-username',
  cohort: 'learner-cohort',
};
const FIELD_ORDER: FieldName[] = ['fullName', 'username', 'phone', 'cohort'];

/** Which form field an Edge Function error belongs to (E01-REQ-26). */
const FIELD_BY_CODE: Partial<Record<ErrorCode, FieldName>> = {
  USERNAME_INVALID: 'username',
  USERNAME_TAKEN: 'username',
  PHONE_INVALID: 'phone',
  PHONE_TAKEN: 'phone',
  FULL_NAME_REQUIRED: 'fullName',
  NOT_FOUND: 'cohort',
};

/** E01-REQ-24: creates the account and its enrollment ending on the cohort's end date. */
export function LearnerFormDialog({
  onClose,
  onCreated,
  defaultCohortId = '',
}: {
  onClose: () => void;
  onCreated: (account: CreatedAccount) => void;
  /** Opened from a Lớp page: that Lớp is already chosen. */
  defaultCohortId?: string;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const cohorts = useQuery({ queryKey: ['cohorts'], queryFn: () => api.listCohorts() });
  const [values, setValues] = useState({ fullName: '', phone: '', username: '', cohort: defaultCohortId });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();

  const activeCohorts = (cohorts.data ?? []).filter((item) => item.cohort.status === 'active');
  const selected = activeCohorts.find((item) => item.cohort.id === values.cohort);

  const create = useMutation({
    mutationFn: (input: { full_name: string; username: string; phone: string; cohort_id: string }) =>
      api.createLearner(input),
    onSuccess: async (account) => {
      await queryClient.invalidateQueries({ queryKey: ['cohorts'] });
      await queryClient.invalidateQueries({ queryKey: ['learners'] });
      onCreated(account);
    },
    onError: (error) => {
      const field = error instanceof ApiError && error.code !== 'NETWORK' ? FIELD_BY_CODE[error.code] : undefined;
      if (field) {
        const message = error instanceof ApiError ? errorMessages[error.code] : errorText(error);
        setErrors((prev) => ({ ...prev, [field]: message }));
        document.getElementById(FIELD_IDS[field])?.focus();
      } else {
        setFormError(errorText(error));
      }
    },
  });

  /** Validates one field with the shared rules (BR-02, BR-02a); returns the Vietnamese error or undefined. */
  function check(field: FieldName, value: string): string | undefined {
    switch (field) {
      case 'fullName':
        return value.trim() ? undefined : errorMessages.FULL_NAME_REQUIRED;
      case 'username': {
        const result = validateUsername(value);
        return result.ok ? undefined : errorMessages[result.code];
      }
      case 'phone': {
        const result = validatePhone(value);
        return result.ok ? undefined : errorMessages[result.code];
      }
      case 'cohort':
        return value ? undefined : vi.learnerForm.cohortRequired;
    }
  }

  function set(field: FieldName, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  function blur(field: FieldName) {
    setErrors((prev) => ({ ...prev, [field]: check(field, values[field]) }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const next: Errors = {};
    for (const field of FIELD_ORDER) next[field] = check(field, values[field]);
    setErrors(next);
    const firstInvalid = FIELD_ORDER.find((field) => next[field]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }
    const username = validateUsername(values.username);
    const phone = validatePhone(values.phone);
    if (!username.ok || !phone.ok) return;
    create.mutate({
      full_name: values.fullName.trim(),
      username: username.value,
      phone: phone.value,
      cohort_id: values.cohort,
    });
  }

  function field(name: FieldName) {
    return {
      id: FIELD_IDS[name],
      className: inputClass,
      value: values[name],
      'aria-invalid': errors[name] ? true : undefined,
      'aria-describedby': errors[name] ? `${FIELD_IDS[name]}-error` : undefined,
      onBlur: () => blur(name),
    } as const;
  }

  const dirty = Object.entries(values).some(([key, v]) => v.trim() !== '' && !(key === 'cohort' && v === defaultCohortId));

  return (
    <Modal title={vi.learnerForm.title} onClose={onClose} dirty={dirty}>
      <form onSubmit={submit} noValidate>
        <h3 className="mb-4 text-lg font-semibold">{vi.learnerForm.sectionInfo}</h3>
        <div className="grid grid-cols-2 gap-4">
          <Field id={FIELD_IDS.fullName} label={vi.learnerForm.fullName} error={errors.fullName}>
            <input {...field('fullName')} onChange={(e) => set('fullName', e.target.value)} autoComplete="off" />
          </Field>
          <Field id={FIELD_IDS.phone} label={vi.learnerForm.phone} error={errors.phone}>
            <input {...field('phone')} type="tel" onChange={(e) => set('phone', e.target.value)} autoComplete="off" />
          </Field>
          <Field id={FIELD_IDS.username} label={vi.learnerForm.username} error={errors.username}>
            <input {...field('username')} onChange={(e) => set('username', e.target.value)} autoComplete="off" />
          </Field>
          <Field id={FIELD_IDS.cohort} label={vi.learnerForm.cohort} error={errors.cohort}>
            <select {...field('cohort')} className={selectClass} onChange={(e) => set('cohort', e.target.value)}>
              <option value="">{vi.learnerForm.cohortPlaceholder}</option>
              {activeCohorts.map(({ cohort, course_name }) => (
                <option key={cohort.id} value={cohort.id}>
                  {cohort.name} · {course_name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <p className="mt-3 text-xs text-admin-ink-secondary">{vi.learnerForm.usernameHint}</p>
        {cohorts.isSuccess && activeCohorts.length === 0 && (
          <p className="mt-4 rounded-sm bg-status-warn-bg p-3 text-status-warn-ink">{vi.learnerForm.noCohorts}</p>
        )}

        <h3 className="mb-4 mt-8 text-lg font-semibold">{vi.learnerForm.sectionAccess}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="mb-1 block text-xs font-medium text-admin-ink-secondary">{vi.learnerForm.accessEnd}</span>
            <div data-testid="access-end" className="flex h-11 items-center rounded-md border border-admin-field-border bg-admin-canvas px-3 text-[15px]">
              {selected ? fill(vi.learnerForm.accessEndFollowsCohort, { date: formatDate(selected.cohort.end_date) }) : '—'}
            </div>
          </div>
        </div>

        {formError && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{formError}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={create.isPending}>
            {create.isPending ? vi.common.saving : vi.learnerForm.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
