import type { MyCourseRow } from '@shuoba/shared';
import { fill, formatDate, vi } from '../i18n/vi.ts';

/** Thin progress bar with the "Đã học x/y bài" text, as in the S03 mockup (DESIGN.md progress-bar). */
export function CourseProgress({ done, total, muted = false }: { done: number; total: number; muted?: boolean }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex items-center gap-3">
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={fill(vi.courses.progress, { done: String(done), total: String(total) })}
        className="h-3 flex-1 overflow-hidden rounded-full bg-divider"
      >
        <div className={`h-full rounded-full ${muted ? 'bg-ink-disabled' : 'bg-brand-red'}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="shrink-0 text-sm font-semibold">{fill(vi.courses.progress, { done: String(done), total: String(total) })}</span>
    </div>
  );
}

/**
 * S03 course switcher sheet (E03-REQ-03, E03-REQ-04): every enrollment with name, Lớp, access end date and progress;
 * expired ones greyed with "Hết hạn". Closes by tapping outside, the close button or choosing a course.
 */
export function CourseSwitcher({
  courses,
  currentCourseId,
  onChoose,
  onClose,
}: {
  courses: MyCourseRow[];
  currentCourseId: string;
  onChoose: (course: MyCourseRow) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/50" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="switcher-title"
        className="max-h-[85dvh] w-full max-w-[430px] overflow-y-auto rounded-t-lg bg-surface px-4 pb-6 pt-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-neutral-200" />
        <div className="flex items-start justify-between gap-3">
          <h2 id="switcher-title" className="text-xl font-bold leading-7">
            {vi.courses.switcherTitle}
          </h2>
          <button type="button" onClick={onClose} className="-mr-2 min-h-11 min-w-11 text-sm font-semibold text-brand-red">
            {vi.courses.switcherClose}
          </button>
        </div>
        <p className="mb-4 mt-1 text-sm text-ink-secondary">{vi.courses.switcherHint}</p>
        <ul className="space-y-3">
          {courses.map((course) => {
            const current = course.course_id === currentCourseId;
            const expired = course.is_expired;
            const date = formatDate(course.access_end_date);
            return (
              <li key={course.enrollment_id}>
                <button
                  type="button"
                  aria-current={current ? 'true' : undefined}
                  onClick={() => onChoose(course)}
                  className={`block w-full rounded-lg border p-4 text-left ${
                    current ? 'border-brand-red bg-tint-yellow' : expired ? 'border-transparent bg-surface-muted text-ink-disabled' : 'border-transparent bg-surface-muted'
                  }`}
                >
                  <span className="flex items-start justify-between gap-3">
                    <span className={`text-[17px] font-semibold leading-6 ${expired ? '' : 'text-ink'}`}>{course.course_name}</span>
                    {current && <span className="shrink-0 text-sm font-semibold text-brand-red">{vi.courses.viewing}</span>}
                    {!current && expired && (
                      <span className="shrink-0 rounded-sm bg-divider px-2 py-0.5 text-xs font-medium text-ink-secondary">{vi.courses.expiredBadge}</span>
                    )}
                  </span>
                  <span className={`mb-3 mt-1 block text-sm ${expired ? '' : 'text-ink-secondary'}`}>
                    {course.cohort_name && <span>{fill(vi.courses.cohort, { cohort: course.cohort_name })} · </span>}
                    <span>{fill(expired ? vi.courses.expiredOn : vi.courses.accessEnd, { date })}</span>
                  </span>
                  <CourseProgress done={course.lessons_done} total={course.lessons_total} muted={expired} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
