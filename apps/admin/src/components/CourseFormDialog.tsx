import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CourseRow } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/**
 * E01-REQ-41: saving a course name creates an empty course that cohorts can use.
 * E02-REQ-02: with `course` the dialog edits the name and the short description.
 */
export function CourseFormDialog({
  course,
  onClose,
  onCreated,
}: {
  course?: CourseRow;
  onClose: () => void;
  /** Called after a create or an edit has been saved. */
  onCreated: () => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const editing = course !== undefined;
  const [name, setName] = useState(course?.name ?? '');
  const [shortDescription, setShortDescription] = useState(course?.short_description ?? '');
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const save = useMutation({
    mutationFn: async (courseName: string) => {
      if (course) await api.updateCourse(course.id, { name: courseName, short_description: shortDescription.trim() || null });
      else await api.createCourse(courseName);
    },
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
    save.mutate(name.trim());
  }

  const dirty = editing
    ? name !== course.name || shortDescription !== (course.short_description ?? '')
    : name.trim() !== '';

  return (
    <Modal title={editing ? vi.courseForm.editTitle : vi.courseForm.title} onClose={onClose} dirty={dirty}>
      <form onSubmit={submit} noValidate>
        <h3 className="mb-4 text-lg font-semibold">{vi.courseForm.sectionTitle}</h3>
        <div className="space-y-4">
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
          {editing && (
            <Field id="course-description" label={vi.courseForm.shortDescription} hint={vi.courseForm.shortDescriptionHint}>
              <input
                id="course-description"
                className={inputClass}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
              />
            </Field>
          )}
        </div>
        {formError && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{formError}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={save.isPending}>
            {save.isPending ? vi.common.saving : editing ? vi.courseForm.save : vi.courseForm.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
