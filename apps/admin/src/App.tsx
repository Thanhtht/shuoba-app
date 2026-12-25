import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { useAuth } from './auth/AuthProvider.tsx';
import { Layout } from './components/Layout.tsx';
import { AdminAccountsPage } from './pages/AdminAccountsPage.tsx';
import { AuditLogPage } from './pages/AuditLogPage.tsx';
import { CohortListPage } from './pages/CohortListPage.tsx';
import { CohortOverviewPage } from './pages/CohortOverviewPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { CourseListPage } from './pages/CourseListPage.tsx';
import { ChangePasswordPage } from './pages/ChangePasswordPage.tsx';
import { LearnerDetailPage } from './pages/LearnerDetailPage.tsx';
import { LearnerListPage } from './pages/LearnerListPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { vi } from './i18n/vi.ts';

// The notes editor and the lesson view are big: they load only when a teacher opens a lesson (arch-epic "Stack").
const LessonDetailPage = lazy(() => import('./pages/LessonDetailPage.tsx').then((m) => ({ default: m.LessonDetailPage })));

/** E01-REQ-36: only a super_admin sees "Tài khoản quản trị"; a teacher is sent back to the start page. */
function RequireSuperAdmin() {
  const { account } = useAuth();
  return account?.role === 'super_admin' ? <AdminAccountsPage /> : <Navigate to="/" replace />;
}

function RequireAdmin() {
  const { status, account } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <p className="p-8 text-admin-ink-secondary">{vi.common.loading}</p>;
  if (status === 'signedOut') return <Navigate to="/login" replace />;
  // BR-04: a new account sets its own password before using anything else.
  if (account?.must_set_password && location.pathname !== '/password') return <Navigate to="/password" replace />;
  return <Layout />;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAdmin />}>
        <Route index element={<CohortListPage />} />
        <Route path="cohorts/:cohortId" element={<CohortOverviewPage />} />
        <Route path="learners" element={<LearnerListPage />} />
        <Route path="learners/:id" element={<LearnerDetailPage />} />
        <Route path="courses" element={<CourseListPage />} />
        <Route path="courses/:courseId" element={<CourseDetailPage />} />
        <Route
          path="courses/:courseId/lessons/:lessonId"
          element={
            <Suspense fallback={<p className="pt-8 text-admin-ink-secondary">{vi.common.loading}</p>}>
              <LessonDetailPage />
            </Suspense>
          }
        />
        <Route path="admins" element={<RequireSuperAdmin />} />
        <Route path="audit" element={<AuditLogPage />} />
        <Route path="password" element={<ChangePasswordPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
