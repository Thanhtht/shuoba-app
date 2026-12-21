import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { useAuth } from './auth/AuthProvider.tsx';
import { InstallGate } from './components/InstallGate.tsx';
import { OfflineBar } from './components/ui.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { CourseListPage } from './pages/CourseListPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { SetPasswordPage } from './pages/SetPasswordPage.tsx';
import { vi } from './i18n/vi.ts';

function RequireLearner({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  if (status === 'loading') return <p className="p-6 text-ink-secondary">{vi.common.loading}</p>;
  if (status === 'signedOut') return <Navigate to="/login" replace />;
  // BR-04: while the personal password is not set, nothing else is reachable, whatever the address says.
  if (status === 'mustSetPassword') return <SetPasswordPage />;
  return children;
}

export function App() {
  return (
    <>
      <OfflineBar />
      <InstallGate>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/"
            element={
              <RequireLearner>
                <CourseListPage />
              </RequireLearner>
            }
          />
          <Route
            path="/account"
            element={
              <RequireLearner>
                <AccountPage />
              </RequireLearner>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </InstallGate>
    </>
  );
}
