import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { MyCourseRow } from '@shuoba/shared';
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
