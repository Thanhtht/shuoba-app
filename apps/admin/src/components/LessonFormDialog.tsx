import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { LessonRow } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/** E02-REQ-06: a new lesson is a draft at the end of the course. With `lesson` the dialog edits name and description. */
export function LessonFormDialog({
  courseId,
  lesson,
  onClose,
  onSaved,
}: {
  courseId: string;
  lesson?: LessonRow;
  onClose: () => void;
  onSaved: (kind: 'created' | 'edited') => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const editing = lesson !== undefined;
  const [name, setName] = useState(lesson?.name ?? '');
  const [shortDescription, setShortDescription] = useState(lesson?.short_description ?? '');
  const [fieldError, setFieldError] = useState<string>();
  const [formError, setFormError] = useState<string>();

  const save = useMutation({
    mutationFn: async () => {
      const input = { name: name.trim(), short_description: shortDescription.trim() || null };
      if (lesson) await api.updateLesson(lesson.id, input);
      else await api.createLesson(courseId, input);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['lessons', courseId] });
      await queryClient.invalidateQueries({ queryKey: ['lesson'] });
      onSaved(editing ? 'edited' : 'created');
    },
    onError: (error) => setFormError(errorText(error)),
  });

  function validate(value: string): boolean {
    const message = value.trim() ? undefined : vi.lessonForm.nameRequired;
    setFieldError(message);
    return !message;
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!validate(name)) return;
    save.mutate();
  }

  const dirty = editing
    ? name !== lesson.name || shortDescription !== (lesson.short_description ?? '')
    : name.trim() !== '' || shortDescription.trim() !== '';

  return (
    <Modal title={editing ? vi.lessonForm.editTitle : vi.lessonForm.title} onClose={onClose} dirty={dirty}>
      <form onSubmit={submit} noValidate>
        <h3 className="mb-4 text-lg font-semibold">{vi.lessonForm.sectionTitle}</h3>
        <div className="space-y-4">
          <Field id="lesson-name" label={vi.lessonForm.name} error={fieldError}>
            <input
              id="lesson-name"
              className={inputClass}
              value={name}
              placeholder={vi.lessonForm.namePlaceholder}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'lesson-name-error' : undefined}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => validate(name)}
            />
          </Field>
          <Field id="lesson-description" label={vi.lessonForm.shortDescription}>
            <input id="lesson-description" className={inputClass} value={shortDescription} onChange={(e) => setShortDescription(e.target.value)} />
          </Field>
        </div>
        {!editing && <p className="mt-4 text-admin-ink-secondary">{vi.lessonForm.createdAsDraft}</p>}
        {formError && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{formError}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={save.isPending}>
            {save.isPending ? vi.common.saving : editing ? vi.lessonForm.save : vi.lessonForm.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
