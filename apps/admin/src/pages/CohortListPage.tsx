import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { CohortFormDialog } from '../components/CohortFormDialog.tsx';
import { CourseFormDialog } from '../components/CourseFormDialog.tsx';
import { LearnerFormDialog } from '../components/LearnerFormDialog.tsx';
import { primaryButtonClass, secondaryButtonClass } from '../components/Modal.tsx';
import { OneTimePasswordDialog } from '../components/OneTimePasswordDialog.tsx';
import { formatDate, vi } from '../i18n/vi.ts';
import type { CreatedAccount } from '../lib/api.ts';

type Dialog = 'course' | 'cohort' | 'learner' | null;

/** A08 Lớp list: the landing page after login (E01-REQ-20). */
export function CohortListPage() {
  const api = useApi();
  const cohorts = useQuery({ queryKey: ['cohorts'], queryFn: () => api.listCohorts() });
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => api.listCourses() });
  const [dialog, setDialog] = useState<Dialog>(null);
  // Held only in memory and dropped on close: the one-time password is shown once (BR-05).
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const items = cohorts.data ?? [];
  const noCourses = courses.isSuccess && courses.data.length === 0;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[34px] font-semibold leading-[44px]">{vi.cohorts.title}</h1>
          <p className="text-admin-ink-secondary">{vi.cohorts.subtitle}</p>
        </div>
        <div className="flex gap-3">
          <button type="button" className={secondaryButtonClass} onClick={() => setDialog('course')}>
            {vi.cohorts.createCourse}
          </button>
          <button type="button" className={secondaryButtonClass} onClick={() => setDialog('cohort')}>
            {vi.cohorts.createCohort}
          </button>
          <button type="button" className={primaryButtonClass} onClick={() => setDialog('learner')}>
            {vi.cohorts.addLearner}
          </button>
        </div>
      </div>

      {cohorts.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {cohorts.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void cohorts.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {cohorts.isSuccess && items.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <p className="mb-4 text-lg">{noCourses ? vi.cohorts.emptyNeedCourse : vi.cohorts.emptyTitle}</p>
          <button type="button" className={primaryButtonClass} onClick={() => setDialog(noCourses ? 'course' : 'cohort')}>
            {noCourses ? vi.cohorts.createCourse : vi.cohorts.createCohort}
          </button>
        </div>
      )}
      {cohorts.isSuccess && items.length > 0 && (
        <div className="overflow-x-auto rounded-xs bg-surface">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.cohorts.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.cohorts.columns.course}</th>
                <th className="px-5 py-4 font-normal">{vi.cohorts.columns.endDate}</th>
                <th className="px-5 py-4 font-normal">{vi.cohorts.columns.learners}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {items.map(({ cohort, course_name, learner_count }) => (
                <tr key={cohort.id} className="border-t border-admin-divider">
                  <td className="px-5 py-4 font-medium text-admin-ink">{cohort.name}</td>
                  <td className="px-5 py-4">{course_name}</td>
                  <td className="px-5 py-4">{formatDate(cohort.end_date)}</td>
                  <td className="px-5 py-4">{learner_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-8">
        <h2 className="mb-3 text-lg font-semibold">{vi.cohorts.coursesTitle}</h2>
        {courses.isSuccess && courses.data.length === 0 && <p className="text-admin-ink-secondary">{vi.cohorts.coursesEmpty}</p>}
        <ul className="flex flex-wrap gap-2">
          {(courses.data ?? []).map((course) => (
            <li key={course.id} className="rounded-sm bg-surface px-3 py-1.5">
              {course.name}
            </li>
          ))}
        </ul>
      </section>

      {dialog === 'course' && (
        <CourseFormDialog
          onClose={() => setDialog(null)}
          onCreated={() => {
            setDialog(null);
            setToast(vi.cohorts.toastCourseCreated);
          }}
        />
      )}
      {dialog === 'cohort' && (
        <CohortFormDialog
          onClose={() => setDialog(null)}
          onCreated={() => {
            setDialog(null);
            setToast(vi.cohorts.toastCohortCreated);
          }}
        />
      )}
      {dialog === 'learner' && (
        <LearnerFormDialog
          onClose={() => setDialog(null)}
          onCreated={(account) => {
            setDialog(null);
            setCreated(account);
          }}
        />
      )}
      {created && <OneTimePasswordDialog account={created} onClose={() => setCreated(null)} />}
      {toast && (
        <div role="status" className="fixed right-6 top-6 z-50 rounded-sm bg-admin-ink px-4 py-3 text-white">
          {toast}
        </div>
      )}
    </div>
  );
}
