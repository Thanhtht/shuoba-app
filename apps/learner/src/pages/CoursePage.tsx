import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router';
import { track, type CourseLessonRow, type MyCourseRow } from '@shuoba/shared';
import { useApi, useAuth } from '../auth/AuthProvider.tsx';
import { CourseProgress, CourseSwitcher } from '../components/CourseSwitcher.tsx';
import { fill, formatDate, vi } from '../i18n/vi.ts';
import { getLastCourseId, setLastCourseId } from '../platform/storage.ts';

/** E01-REQ-16: the yellow reminder shows from 7 days before the access end date. */
const ENDING_SOON_DAYS = 7;

/** E03-REQ-01, E03-REQ-02: the course picked last on this phone, else the active course enrolled in most recently. */
export function pickCourse(courses: MyCourseRow[], lastCourseId: string | null): MyCourseRow | undefined {
  const remembered = courses.find((c) => c.course_id === lastCourseId);
  if (remembered) return remembered;
  const active = courses.filter((c) => !c.is_expired);
  const pool = active.length > 0 ? active : courses;
  return [...pool].sort((a, b) => b.enrolled_at.localeCompare(a.enrolled_at))[0];
}

function Marker({ state, current }: { state: CourseLessonRow['state']; current: boolean }) {
  const icon = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (state === 'done') {
    return (
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface ring-2 ring-divider">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-success text-white">
          <svg width="22" height="22" viewBox="0 0 24 24" {...icon} aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
    );
  }
  if (state === 'locked') {
    return (
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-surface-muted text-ink-disabled ring-2 ring-divider">
        <svg width="22" height="22" viewBox="0 0 24 24" {...icon} strokeWidth={2} aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ring-2 ${
        current ? 'bg-brand-red text-white ring-brand-red ring-offset-2' : 'bg-surface text-brand-red ring-brand-red'
      }`}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13l11-6.5z" />
      </svg>
    </span>
  );
}

/** S04 course page: the current course, its progress, the "Học tiếp" card and the ordered lesson path (E03-REQ-01..11). */
export function CoursePage() {
  const api = useApi();
  const { account } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const accountId = account?.id ?? '';
  const courses = useQuery({ queryKey: ['my-courses'], queryFn: () => api.getMyCourses() });
  const [chosenId, setChosenId] = useState<string | null>(() => getLastCourseId(accountId));
  const [switching, setSwitching] = useState(false);
  const [hintFor, setHintFor] = useState<string>();
  const course = courses.data ? pickCourse(courses.data, chosenId) : undefined;
  const lessons = useQuery({
    queryKey: ['course-lessons', course?.course_id],
    queryFn: () => api.getCourseLessons(course!.course_id),
    enabled: !!course && !course.is_expired,
  });
  const notice = (location.state as { notice?: string } | null)?.notice;

  // E03-REQ-33: one event when a course page appears for the first time after app start or after a switch.
  const trackedCourse = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!course || !accountId || trackedCourse.current === course.course_id) return;
    trackedCourse.current = course.course_id;
    track('course_opened', { account_id: accountId, course_id: course.course_id });
  }, [course, accountId]);

  function choose(next: MyCourseRow) {
    setChosenId(next.course_id);
    setLastCourseId(accountId, next.course_id);
    setSwitching(false);
    setHintFor(undefined);
  }

  if (courses.isPending) {
    return (
      <main className="px-4 pb-6 pt-6" aria-label={vi.common.loading}>
        <div role="status" aria-label={vi.common.loading} className="space-y-3">
          <div className="h-12 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-3 animate-pulse rounded-full bg-surface-muted" />
          <div className="h-28 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      </main>
    );
  }
  if (courses.isError) {
    return (
      <main className="px-4 pb-6 pt-6">
        <div role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          <p>{vi.courses.loadFailed}</p>
          <button type="button" onClick={() => void courses.refetch()} className="mt-2 min-h-11 font-semibold underline">
            {vi.common.retry}
          </button>
        </div>
      </main>
    );
  }
  if (!course) {
    return (
      <main className="px-4 pb-6 pt-6">
        <p className="rounded-md bg-surface-muted p-4">{vi.courses.empty}</p>
      </main>
    );
  }

  const date = formatDate(course.access_end_date);
  const endingSoon = !course.is_expired && course.days_left <= ENDING_SOON_DAYS;
  const rows = lessons.data ?? [];
  const next = rows.find((r) => r.is_next);
  const canSwitch = courses.data.length > 1;
  const header = (
    <>
      <div className="mb-4 flex items-center gap-3">
        <img src="/logo.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full" />
        <div className="min-w-0">
          {account && <p className="text-sm text-ink-secondary">{fill(vi.courses.greeting, { name: account.full_name.split(' ').pop() ?? account.full_name })}</p>}
          {canSwitch ? (
            <button
              type="button"
              aria-label={`${course.course_name}. ${vi.courses.switchCourse}`}
              aria-haspopup="dialog"
              onClick={() => setSwitching(true)}
              className="flex min-h-11 max-w-full items-center gap-1 text-left"
            >
              <h1 className="text-[20px] font-bold leading-7">{course.course_name}</h1>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          ) : (
            <h1 className="text-[20px] font-bold leading-7">{course.course_name}</h1>
          )}
        </div>
      </div>
      {!course.is_expired && <CourseProgress done={course.lessons_done} total={course.lessons_total} />}
    </>
  );

  return (
    <main className="px-4 pb-6 pt-6">
      {header}
      {notice && (
        <p role="status" className="mt-4 rounded-md bg-tint-yellow p-3 text-sm">
          {notice}
        </p>
      )}
      {endingSoon && (
        <p role="status" className="mt-4 rounded-md bg-tint-yellow p-3 text-sm">
          {fill(vi.courses.endingSoon, { date })}
        </p>
      )}
      {course.is_expired && (
        <p role="status" className="mt-4 rounded-md bg-surface-muted p-4">
          {fill(vi.courses.expiredClosed, { date })}
        </p>
      )}

      {!course.is_expired && lessons.isPending && (
        <div role="status" aria-label={vi.common.loading} className="mt-5 space-y-3">
          <div className="h-28 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-16 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      )}
      {!course.is_expired && lessons.isError && (
        <div role="alert" className="mt-5 rounded-md bg-error-tint p-4 text-error-ink">
          <p>{vi.courses.lessonsFailed}</p>
          <button type="button" onClick={() => void lessons.refetch()} className="mt-2 min-h-11 font-semibold underline">
            {vi.common.retry}
          </button>
        </div>
      )}
      {lessons.isSuccess && rows.length === 0 && <p className="mt-5 rounded-md bg-surface-muted p-4">{vi.courses.noLessons}</p>}
      {lessons.isSuccess && rows.length > 0 && (
        <>
          {next ? (
            <section aria-label={vi.courses.continue} className="mt-5 rounded-lg bg-tint-yellow p-4">
              <div className="flex items-center gap-3">
                {next.first_hanzi && (
                  <span lang="zh-Hans" className="text-[40px] font-bold leading-[48px]">
                    {next.first_hanzi}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-sm text-ink-secondary">{fill(vi.courses.continueFrom, { n: String(next.lesson_number) })}</p>
                  <p className="text-lg font-bold leading-6">{next.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void navigate(`/lesson/${next.lesson_id}`)}
                className="mt-3 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-md bg-brand-red px-5 text-[17px] font-bold text-white"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M8 5.5v13l11-6.5z" />
                </svg>
                {vi.courses.continue}
              </button>
            </section>
          ) : (
            // E03-REQ-58: the whole card opens the word review; the button inside is the keyboard target.
            <section className="mt-5 cursor-pointer rounded-lg bg-tint-yellow p-4" onClick={() => void navigate('/review')}>
              <p className="text-lg font-bold leading-6">{fill(vi.courses.allDone, { n: String(rows.length) })}</p>
              <button
                type="button"
                className="mt-3 inline-flex h-[52px] w-full items-center justify-center rounded-md bg-brand-red px-5 text-[17px] font-bold text-white"
              >
                {vi.courses.reviewWords}
              </button>
            </section>
          )}
          <div className="mb-2 mt-6 flex items-baseline justify-between">
            <h2 className="text-xl font-bold leading-7">{vi.courses.lessonsTitle}</h2>
            <span className="text-sm text-ink-secondary">{fill(vi.courses.lessonCount, { n: String(rows.length) })}</span>
          </div>
          <ol>
            {rows.map((row, index) => {
              const current = row.is_next;
              const label =
                row.state === 'done' ? vi.courses.stateDone : row.state === 'locked' ? vi.courses.stateLocked : current ? vi.courses.stateCurrent : vi.courses.stateOpen;
              const last = index === rows.length - 1;
              return (
                <li key={row.lesson_id} className="relative pb-3">
                  {!last && (
                    <span
                      aria-hidden="true"
                      className={`absolute -bottom-2 left-[35px] top-[64px] w-0.5 ${row.state === 'done' ? 'bg-brand-red' : 'bg-divider'}`}
                    />
                  )}
                  <button
                    type="button"
                    aria-label={`${fill(vi.courses.lessonNumber, { n: String(row.lesson_number) })}, ${label}. ${row.name}`}
                    onClick={() => {
                      if (row.state === 'locked') setHintFor(row.lesson_id);
                      else void navigate(`/lesson/${row.lesson_id}`);
                    }}
                    className={`flex min-h-[72px] w-full items-center gap-4 rounded-lg p-2 text-left ${current ? 'bg-tint-yellow' : ''}`}
                  >
                    <Marker state={row.state} current={current} />
                    <span className="min-w-0">
                      <span className="block text-sm text-ink-secondary">
                        {fill(vi.courses.lessonNumber, { n: String(row.lesson_number) })} · {label}
                      </span>
                      <span className={`block text-[17px] font-bold leading-6 ${row.state === 'locked' ? 'text-ink-disabled' : ''}`}>{row.name}</span>
                    </span>
                    {row.best_score_percent !== null && (
                      <span className="ml-auto shrink-0 rounded-full bg-surface-muted px-3 py-1 text-sm font-semibold">
                        {fill(vi.courses.bestScore, { n: String(row.best_score_percent) })}
                      </span>
                    )}
                  </button>
                  {hintFor === row.lesson_id && (
                    <p
                      role="status"
                      ref={(el) => el?.scrollIntoView?.({ block: 'nearest' })}
                      className="mt-2 ml-[72px] rounded-md bg-surface-muted p-3 text-sm"
                    >
                      {fill(vi.courses.lockedHint, { n: String(row.lesson_number - 1) })}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}

      {switching && <CourseSwitcher courses={courses.data} currentCourseId={course.course_id} onChoose={choose} onClose={() => setSwitching(false)} />}
    </main>
  );
}
