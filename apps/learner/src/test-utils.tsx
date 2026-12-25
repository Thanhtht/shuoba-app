import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { LessonContent } from '@shuoba/lesson-view';
import type { CourseLessonRow, MyCourseRow } from '@shuoba/shared';
import { MemoryRouter } from 'react-router';
import { vi as vitest } from 'vitest';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import type { LearnerAccount, LearnerApi } from './lib/api.ts';

export const lan: LearnerAccount = {
  id: 'acc-lan',
  full_name: 'Nguyễn Thị Lan',
  username: 'lan.nguyen',
  phone: '+84912345678',
  must_set_password: false,
};
export const lanFirstLogin: LearnerAccount = { ...lan, must_set_password: true };

export function makeCourse(overrides: Partial<MyCourseRow> = {}): MyCourseRow {
  return {
    enrollment_id: 'enr-1',
    course_id: 'course-1',
    course_name: 'Tiếng Trung nhà máy',
    cohort_id: 'cohort-1',
    cohort_name: 'K1',
    access_end_date: '2027-06-30',
    is_expired: false,
    days_left: 100,
    lessons_done: 3,
    lessons_total: 12,
    enrolled_at: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

export function makeLesson(number: number, overrides: Partial<CourseLessonRow> = {}): CourseLessonRow {
  return {
    lesson_id: `lesson-${number}`,
    lesson_number: number,
    name: `Bài học số ${number}`,
    short_description: null,
    state: 'locked',
    is_next: false,
    first_hanzi: null,
    best_score_percent: null,
    ...overrides,
  };
}

/** Lessons 1-2 done, 3 open and next, 4-5 locked (the unlock rule of BR-14, computed by the server). */
export function makeLessons(): CourseLessonRow[] {
  return [
    makeLesson(1, { state: 'done' }),
    makeLesson(2, { state: 'done' }),
    makeLesson(3, { state: 'open', is_next: true, first_hanzi: '請假' }),
    makeLesson(4),
    makeLesson(5),
  ];
}

export function makeContent(lessonId = 'lesson-3', overrides: Partial<LessonContent> = {}): LessonContent {
  return {
    lesson: { id: lessonId, course_id: 'course-1', name: 'Bài học số 3', short_description: null, status: 'published', position: 3 },
    notes: { version: 1, content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ghi chú của bài' }] }] } },
    videos: [],
    vocabulary: [],
    questions: [],
    ...overrides,
  };
}

/** A fake backend: signed out, one active course, unless overridden. */
export function makeApi(overrides: Partial<LearnerApi> = {}): LearnerApi {
  return {
    login: vitest.fn().mockResolvedValue(lan),
    restoreSession: vitest.fn().mockResolvedValue(null),
    setPassword: vitest.fn().mockResolvedValue(undefined),
    getMyCourses: vitest.fn().mockResolvedValue([makeCourse()]),
    getCourseLessons: vitest.fn().mockResolvedValue(makeLessons()),
    getReviewWords: vitest.fn().mockResolvedValue([]),
    getLessonContent: vitest.fn().mockImplementation(async (id: string) => makeContent(id)),
    markLessonDone: vitest.fn().mockResolvedValue('2026-12-24T00:00:00Z'),
    submitQuiz: vitest.fn().mockRejectedValue(new Error('submitQuiz is not set up in this test')),
    getLatestQuizAttempt: vitest.fn().mockResolvedValue(null),
    getFileUrl: vitest.fn().mockResolvedValue('https://files.test/x'),
    changePhone: vitest.fn().mockImplementation(async (phone: string) => phone),
    logout: vitest.fn().mockResolvedValue(undefined),
    forgetSession: vitest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

export function renderApp(api: LearnerApi, route = '/') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider api={api}>
        <MemoryRouter initialEntries={[route]}>
          <App />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}
