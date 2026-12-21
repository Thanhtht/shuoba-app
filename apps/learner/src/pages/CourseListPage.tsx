import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { MyCourseRow } from '@shuoba/shared';
import { useApi, useAuth } from '../auth/AuthProvider.tsx';
import { fill, formatDate, vi } from '../i18n/vi.ts';

/** E01-REQ-16: the yellow reminder shows from 7 days before the access end date. */
const ENDING_SOON_DAYS = 7;

function CourseCard({ course }: { course: MyCourseRow }) {
  const date = formatDate(course.access_end_date);
  const expired = course.is_expired;
  const endingSoon = !expired && course.days_left <= ENDING_SOON_DAYS;
  // E01-REQ-15: opening an expired course shows why it is closed instead of its content.
  const [opened, setOpened] = useState(false);
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <h2 className={`text-[17px] font-semibold leading-6 ${expired ? '' : 'text-ink'}`}>{course.course_name}</h2>
        {expired && (
          <span className="shrink-0 rounded-sm bg-divider px-2 py-0.5 text-xs font-medium text-ink-secondary">
            {vi.courses.expiredBadge}
          </span>
        )}
      </div>
      <p className={`mt-1 text-sm ${expired ? '' : 'text-ink-secondary'}`}>
        {course.cohort_name && <span>{fill(vi.courses.cohort, { cohort: course.cohort_name })} · </span>}
        <span>{fill(expired ? vi.courses.expiredOn : vi.courses.accessEnd, { date })}</span>
      </p>
    </>
  );
  return (
    <li
      className={`rounded-lg p-4 ${expired ? 'bg-surface-muted text-ink-disabled' : 'bg-tint-yellow'}`}
      aria-label={course.course_name}
    >
      {expired ? (
        <button type="button" onClick={() => setOpened((v) => !v)} aria-expanded={opened} className="block min-h-11 w-full text-left">
          {body}
        </button>
      ) : (
        body
      )}
      {expired && opened && (
        <p role="status" className="mt-3 rounded-md bg-surface p-3 text-sm text-ink">
          {fill(vi.courses.expiredClosed, { date })}
        </p>
      )}
      {endingSoon && (
        <p role="status" className="mt-3 rounded-md bg-surface p-3 text-sm text-ink">
          {fill(vi.courses.endingSoon, { date })}
        </p>
      )}
    </li>
  );
}

/** S03: the learner's courses, read through `get_my_courses()` (E01-REQ-13, E01-REQ-14). */
export function CourseListPage() {
  const api = useApi();
  const { account, logout } = useAuth();
  const courses = useQuery({ queryKey: ['my-courses'], queryFn: () => api.getMyCourses() });

  return (
    <main className="mx-auto min-h-screen w-full max-w-[430px] px-4 pb-8 pt-6">
      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          {account && <p className="text-sm text-ink-secondary">{fill(vi.courses.greeting, { name: account.full_name })}</p>}
          <h1 className="text-[22px] font-bold leading-[30px]">{vi.courses.title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-4">
          <Link to="/account" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-red">
            {vi.courses.account}
          </Link>
          <button type="button" onClick={() => void logout()} className="min-h-11 text-sm font-semibold text-brand-red">
            {vi.courses.logout}
          </button>
        </div>
      </header>

      {courses.isPending && (
        <div aria-label={vi.common.loading} role="status" className="space-y-3">
          <div className="h-20 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      )}
      {courses.isError && (
        <div role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          <p>{vi.courses.loadFailed}</p>
          <button type="button" onClick={() => void courses.refetch()} className="mt-2 min-h-11 font-semibold underline">
            {vi.common.retry}
          </button>
        </div>
      )}
      {courses.isSuccess && courses.data.length === 0 && <p className="rounded-md bg-surface-muted p-4">{vi.courses.empty}</p>}
      {courses.isSuccess && courses.data.length > 0 && (
        <ul className="space-y-3">
          {courses.data.map((course) => (
            <CourseCard key={course.enrollment_id} course={course} />
          ))}
        </ul>
      )}
    </main>
  );
}
