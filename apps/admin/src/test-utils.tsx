import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { vi as vitest } from 'vitest';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import type { CourseRow, LessonRow } from '@shuoba/shared';
import type { LessonContent } from '@shuoba/lesson-view';
import type { AdminAccount, AdminListItem, AdminApi, CohortLearnerRow, CohortProgress, LearnerDetail, LearnerListItem, LearnerSummary } from './lib/api.ts';

export const teacher: AdminAccount = {
  id: 'acc-1',
  center_id: 'center-a',
  role: 'admin',
  full_name: 'Cô Hà',
  username: 'ha.giaovien',
  must_set_password: false,
};

export function makeCourse(overrides: Partial<CourseRow> = {}): CourseRow {
  return {
    id: 'course-1',
    center_id: 'center-a',
    name: 'Tiếng Trung nhà máy',
    short_description: null,
    position: 1,
    status: 'active',
    created_at: '',
    ...overrides,
  };
}

export function makeLesson(overrides: Partial<LessonRow> = {}): LessonRow {
  return {
    id: 'lesson-1',
    name: 'Chào hỏi đồng nghiệp',
    short_description: null,
    position: 1,
    status: 'draft',
    first_published_at: null,
    video_count: 0,
    word_count: 0,
    question_count: 0,
    ...overrides,
  };
}

export function makeLessonContent(overrides: Partial<LessonContent> = {}): LessonContent {
  return {
    lesson: { id: 'lesson-1', course_id: 'course-1', name: 'Chào hỏi đồng nghiệp', short_description: null, status: 'draft', position: 1 },
    notes: null,
    videos: [],
    vocabulary: [],
    questions: [],
    ...overrides,
  };
}

export function makeCohortItem(overrides: { id?: string; name?: string; end_date?: string; learner_count?: number } = {}) {
  return {
    cohort: {
      id: overrides.id ?? 'cohort-1',
      center_id: 'center-a',
      course_id: 'course-1',
      name: overrides.name ?? 'K1',
      end_date: overrides.end_date ?? '2027-06-30',
      status: 'active' as const,
      created_at: '',
    },
    course_name: 'Tiếng Trung nhà máy',
    learner_count: overrides.learner_count ?? 0,
  };
}

export function makeCohortLearner(overrides: Partial<CohortLearnerRow> = {}): CohortLearnerRow {
  return {
    account_id: 'acc-lan',
    enrollment_id: 'enr-lan',
    full_name: 'Nguyễn Thị Lan',
    username: 'lan.nguyen',
    phone: '+84912345678',
    access_end_date: '2027-06-30',
    ends_soon: false,
    status: 'studying',
    idle_days: 0,
    days_since_study: 0,
    last_study_at: '2026-12-25T03:00:00Z',
    started: true,
    current_lesson_number: 2,
    lessons_done: 1,
    lessons_total: 3,
    latest_score_percent: 90,
    latest_passed: true,
    cells: [
      { lesson_id: 'l1', completed: true, best_score_percent: 90 },
      { lesson_id: 'l2', completed: false, best_score_percent: null },
      { lesson_id: 'l3', completed: false, best_score_percent: null },
    ],
    ...overrides,
  };
}

export function makeCohortProgress(overrides: Partial<CohortProgress> = {}): CohortProgress {
  return {
    cohort: { id: 'cohort-1', name: 'K1', end_date: '2027-06-30', course_name: 'Tiếng Trung nhà máy' },
    lessons: [
      { id: 'l1', number: 1, name: 'Chào hỏi' },
      { id: 'l2', number: 2, name: 'Giới thiệu bản thân' },
      { id: 'l3', number: 3, name: 'An toàn lao động' },
    ],
    learners: [makeCohortLearner()],
    ...overrides,
  };
}

export const owner: AdminAccount = { ...teacher, id: 'acc-owner', role: 'super_admin', full_name: 'Thành', username: 'thanhth' };
export const adminItems: AdminListItem[] = [
  { id: 'acc-owner', full_name: 'Thành', username: 'thanhth', role: 'super_admin', status: 'active' },
  { id: 'acc-1', full_name: 'Cô Hà', username: 'co.ha', role: 'admin', status: 'active' },
];

export const lan: LearnerSummary = {
  id: 'acc-lan',
  full_name: 'Nguyễn Thị Lan',
  username: 'lan.nguyen',
  phone: '+84912345678',
  status: 'active',
  device_limit: 1,
};
export const minh: LearnerSummary = { ...lan, id: 'acc-minh', full_name: 'Trần Văn Minh', username: 'minh.tran', phone: '+84933333333' };
export const lanItem: LearnerListItem = { learner: lan, cohorts: [{ id: 'cohort-1', name: 'K1' }] };
export const minhItem: LearnerListItem = { learner: minh, cohorts: [{ id: 'cohort-2', name: 'K2' }] };
export const lanDetail: LearnerDetail = {
  learner: lan,
  enrollments: [
    {
      id: 'enr-1',
      cohort_id: 'cohort-1',
      cohort_name: 'K1',
      course_name: 'Tiếng Trung nhà máy',
      access_end_date: '2099-06-30',
      status: 'active',
    },
  ],
};

/** A fake backend: signed in as the teacher with one course and one cohort, unless overridden. */
export function makeApi(overrides: Partial<AdminApi> = {}): AdminApi {
  return {
    login: vitest.fn().mockResolvedValue(teacher),
    restoreSession: vitest.fn().mockResolvedValue(teacher),
    recordActivity: vitest.fn(),
    verifySession: vitest.fn().mockResolvedValue(undefined),
    logout: vitest.fn().mockResolvedValue(undefined),
    listCourses: vitest.fn().mockResolvedValue([makeCourse()]),
    createCourse: vitest.fn().mockResolvedValue(makeCourse()),
    updateCourse: vitest.fn().mockResolvedValue(undefined),
    setCourseStatus: vitest.fn().mockResolvedValue(undefined),
    reorderCourses: vitest.fn().mockResolvedValue(undefined),
    listLessons: vitest.fn().mockResolvedValue([]),
    createLesson: vitest.fn().mockResolvedValue('lesson-new'),
    updateLesson: vitest.fn().mockResolvedValue(undefined),
    setLessonStatus: vitest.fn().mockResolvedValue(undefined),
    deleteDraftLesson: vitest.fn().mockResolvedValue(undefined),
    reorderLessons: vitest.fn().mockResolvedValue(undefined),
    getLessonContent: vitest.fn().mockResolvedValue(makeLessonContent()),
    saveLessonNotes: vitest.fn().mockResolvedValue(1),
    uploadNoteImage: vitest.fn().mockResolvedValue('center-a/lesson-1/img.png'),
    getFileUrl: vitest.fn().mockResolvedValue('https://files.example/img.png'),
    getVideoSizeLimit: vitest.fn().mockResolvedValue(50 * 1024 * 1024),
    listVideoUploads: vitest.fn().mockResolvedValue([]),
    startVideoUpload: vitest.fn().mockResolvedValue({ uploadId: 'up-1', filePath: 'center-a/course-1/lesson-1/up-1.mp4' }),
    sendVideoFile: vitest.fn().mockReturnValue({ done: Promise.resolve(), abort: vitest.fn().mockResolvedValue(undefined) }),
    finishVideoUpload: vitest.fn().mockResolvedValue('video-new'),
    cancelVideoUpload: vitest.fn().mockResolvedValue(undefined),
    deleteVideo: vitest.fn().mockResolvedValue(undefined),
    updateVideo: vitest.fn().mockResolvedValue(undefined),
    reorderVideos: vitest.fn().mockResolvedValue(undefined),
    saveVocabulary: vitest.fn().mockResolvedValue([]),
    updateWord: vitest.fn().mockResolvedValue(undefined),
    deleteWord: vitest.fn().mockResolvedValue(undefined),
    reorderWords: vitest.fn().mockResolvedValue(undefined),
    generateWordAudio: vitest.fn().mockResolvedValue([]),
    setWordRecording: vitest.fn().mockResolvedValue(undefined),
    listVoices: vitest.fn().mockResolvedValue({ voices: [{ name: 'cmn-TW-Standard-A', gender: 'FEMALE', kind: 'Standard' }], currentVoice: 'cmn-TW-Standard-A', convertToTraditional: false }),
    makeVoiceSamples: vitest.fn().mockResolvedValue([]),
    saveQuestion: vitest.fn().mockResolvedValue('question-new'),
    deleteQuestion: vitest.fn().mockResolvedValue(undefined),
    reorderQuestions: vitest.fn().mockResolvedValue(undefined),
    listQuestionKeys: vitest.fn().mockResolvedValue({}),
    listCohorts: vitest.fn().mockResolvedValue([makeCohortItem()]),
    getCohortProgress: vitest.fn().mockResolvedValue(makeCohortProgress()),
    getLearnerProgress: vitest.fn().mockResolvedValue([]),
    createCohort: vitest.fn().mockResolvedValue(makeCohortItem().cohort),
    createLearner: vitest.fn().mockResolvedValue({
      account_id: 'acc-2',
      username: 'lan.nguyen',
      phone: '+84912345678',
      one_time_password: 'Xk7mP2qR',
    }),
    listAdmins: vitest.fn().mockResolvedValue(adminItems),
    createAdmin: vitest.fn().mockResolvedValue({
      account_id: 'acc-new',
      username: 'co.mai',
      phone: null,
      one_time_password: 'Hk3nV9sD',
    }),
    listLearners: vitest.fn().mockResolvedValue([lanItem, minhItem]),
    getLearner: vitest.fn().mockResolvedValue(lanDetail),
    enrollLearner: vitest.fn().mockResolvedValue(undefined),
    setAccessEndDate: vitest.fn().mockResolvedValue(undefined),
    removeEnrollment: vitest.fn().mockResolvedValue(undefined),
    resetPassword: vitest.fn().mockResolvedValue({
      account_id: 'acc-lan',
      username: 'lan.nguyen',
      phone: '+84912345678',
      one_time_password: 'Zq8wT4nB',
    }),
    setFullName: vitest.fn().mockResolvedValue(undefined),
    setDeviceLimit: vitest.fn().mockResolvedValue(undefined),
    setAccountStatus: vitest.fn().mockResolvedValue(undefined),
    anonymizeAccount: vitest.fn().mockResolvedValue(undefined),
    hideCohort: vitest.fn().mockResolvedValue(undefined),
    listAuditLog: vitest.fn().mockResolvedValue([]),
    changePassword: vitest.fn().mockResolvedValue(teacher),
    ...overrides,
  };
}

export function renderApp(api: AdminApi, route = '/') {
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
