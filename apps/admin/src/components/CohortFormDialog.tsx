import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, selectClass, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

interface Errors {
  name?: string;
  course?: string;
  endDate?: string;
}

/** E01-REQ-23: saving a cohort with name, course and end date creates it in the admin's center. */
export function CohortFormDialog({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => api.listCourses() });
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [endDate, setEndDate] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string>();

  const create = useMutation({
    mutationFn: () => api.createCohort({ name: name.trim(), course_id: courseId, end_date: endDate }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cohorts'] });
      onCreated();
    },
    onError: (error) => setFormError(errorText(error)),
  });

  const activeCourses = (courses.data ?? []).filter((c) => c.status === 'active');

  function check(field: keyof Errors, value: string): string | undefined {
    if (field === 'name') return value.trim() ? undefined : vi.cohortForm.nameRequired;
    if (field === 'course') return value ? undefined : vi.cohortForm.courseRequired;
    return value ? undefined : vi.cohortForm.endDateRequired;
  }

  function blur(field: keyof Errors, value: string) {
    setErrors((prev) => ({ ...prev, [field]: check(field, value) }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const next: Errors = { name: check('name', name), course: check('course', courseId), endDate: check('endDate', endDate) };
    setErrors(next);
    if (next.name) return document.getElementById('cohort-name')?.focus();
    if (next.course) return document.getElementById('cohort-course')?.focus();
    if (next.endDate) return document.getElementById('cohort-end-date')?.focus();
    create.mutate();
  }

  const noCourses = courses.isSuccess && activeCourses.length === 0;

  return (
    <Modal title={vi.cohortForm.title} onClose={onClose} dirty={name.trim() !== '' || courseId !== '' || endDate !== ''}>
      <form onSubmit={submit} noValidate>
        <h3 className="mb-4 text-lg font-semibold">{vi.cohortForm.sectionTitle}</h3>
        {noCourses && <p className="mb-4 rounded-sm bg-status-warn-bg p-3 text-status-warn-ink">{vi.cohortForm.noCourses}</p>}
        <div className="grid grid-cols-2 gap-4">
          <Field id="cohort-name" label={vi.cohortForm.name} error={errors.name}>
            <input
              id="cohort-name"
              className={inputClass}
              value={name}
              placeholder={vi.cohortForm.namePlaceholder}
              aria-invalid={errors.name ? true : undefined}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => blur('name', name)}
            />
          </Field>
          <Field id="cohort-course" label={vi.cohortForm.course} error={errors.course}>
            <select
              id="cohort-course"
              className={selectClass}
              value={courseId}
              aria-invalid={errors.course ? true : undefined}
              onChange={(e) => setCourseId(e.target.value)}
              onBlur={() => blur('course', courseId)}
            >
              <option value="">{vi.cohortForm.coursePlaceholder}</option>
              {activeCourses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="cohort-end-date" label={vi.cohortForm.endDate} error={errors.endDate}>
            <input
              id="cohort-end-date"
              type="date"
              className={inputClass}
              value={endDate}
              aria-invalid={errors.endDate ? true : undefined}
              onChange={(e) => setEndDate(e.target.value)}
              onBlur={() => blur('endDate', endDate)}
            />
          </Field>
        </div>
        {formError && <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">{formError}</p>}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={create.isPending}>
            {create.isPending ? vi.common.saving : vi.cohortForm.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
