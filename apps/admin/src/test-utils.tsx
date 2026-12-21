import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { vi as vitest } from 'vitest';
import { App } from './App.tsx';
import { AuthProvider } from './auth/AuthProvider.tsx';
import type { AdminAccount, AdminApi } from './lib/api.ts';

export const teacher: AdminAccount = {
  id: 'acc-1',
  center_id: 'center-a',
  role: 'admin',
  full_name: 'Cô Hà',
  username: 'ha.giaovien',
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

/** A fake backend: signed in as the teacher with one course and one cohort, unless overridden. */
export function makeApi(overrides: Partial<AdminApi> = {}): AdminApi {
  return {
    login: vitest.fn().mockResolvedValue(teacher),
    restoreSession: vitest.fn().mockResolvedValue(teacher),
    recordActivity: vitest.fn(),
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
