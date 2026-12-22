import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { vi as vitest } from 'vitest';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import type { AdminAccount, AdminListItem, AdminApi, LearnerDetail, LearnerListItem, LearnerSummary } from './lib/api.ts';

export const teacher: AdminAccount = {
  id: 'acc-1',
  center_id: 'center-a',
  role: 'admin',
  full_name: 'Cô Hà',
  username: 'ha.giaovien',
  must_set_password: false,
};

export function makeCourse(overrides: Partial<{ id: string; name: string }> = {}) {
  return { id: 'course-1', center_id: 'center-a', name: 'Tiếng Trung nhà máy', status: 'active' as const, created_at: '', ...overrides };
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
    listCohorts: vitest.fn().mockResolvedValue([makeCohortItem()]),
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
