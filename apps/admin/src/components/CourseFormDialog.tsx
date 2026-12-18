import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/** E01-REQ-41: saving a course name creates an empty course that cohorts can use. */
export function CourseFormDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const create = useMutation({
    mutationFn: (courseName: string) => api.createCourse(courseName),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
      onCreated();
    },
    onError: (error) => setFormError(errorText(error)),
  });

  function validate(value: string): boolean {
    const message = value.trim() ? undefined : vi.courseForm.nameRequired;
    setFieldError(message);
    return !message;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!validate(name)) return;
    create.mutate(name.trim());
  }

  return (
    <Modal title={vi.courseForm.title} onClose={onClose} dirty={name.trim() !== ''}>
      <form onSubmit={submit} noValidate>
        <h3 className="mb-4 text-lg font-semibold">{vi.courseForm.sectionTitle}</h3>
        <Field id="course-name" label={vi.courseForm.name} error={fieldError}>
          <input
            id="course-name"
            className={inputClass}
            value={name}
            placeholder={vi.courseForm.namePlaceholder}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? 'course-name-error' : undefined}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => validate(name)}
          />
        </Field>
        {formError && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{formError}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={create.isPending}>
            {create.isPending ? vi.common.saving : vi.courseForm.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
