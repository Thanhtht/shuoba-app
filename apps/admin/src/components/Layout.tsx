import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';

/** Admin shell: left sidebar (DESIGN.md "admin-sidebar") and the page content. */
export function Layout() {
  const { account, logout } = useAuth();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-surface shadow-[6px_0_18px_rgba(0,0,0,0.06)] md:w-64">
        <div className="px-6 py-6 text-xl font-semibold text-brand-red">{vi.appName}</div>
        {account && (
          <div className="px-6 pb-4">
            <div className="font-medium">{account.full_name}</div>
            <div className="text-xs text-admin-ink-secondary">{vi.roles[account.role]}</div>
          </div>
        )}
        <nav aria-label={vi.nav.groupLearners} className="flex-1 px-3">
          <div className="px-3 py-2 text-xs font-medium text-admin-ink-secondary">{vi.nav.groupLearners}</div>
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 ${isActive ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
            }
          >
            {vi.nav.cohorts}
          </NavLink>
          <NavLink
            to="/learners"
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 ${isActive ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
            }
          >
            {vi.nav.learners}
          </NavLink>
          <div className="mt-4 px-3 py-2 text-xs font-medium text-admin-ink-secondary">{vi.nav.groupAccount}</div>
          {account?.role === 'super_admin' && (
            <NavLink
              to="/admins"
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 ${isActive ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
              }
            >
              {vi.nav.admins}
            </NavLink>
          )}
          <NavLink
            to="/audit"
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 ${isActive ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
            }
          >
            {vi.nav.audit}
          </NavLink>

          <NavLink
            to="/password"
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 ${isActive ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
            }
          >
            {vi.nav.changePassword}
          </NavLink>
        </nav>
        <div className="border-t border-admin-divider px-6 py-4">
          <div className="mb-2 text-xs text-admin-ink-secondary">{account?.username}</div>
          <button type="button" onClick={() => void logout()} className="text-brand-red">
            {vi.nav.logout}
          </button>
        </div>
      </aside>
      <main className="flex-1 px-6 py-8 md:px-12">
        <Outlet />
      </main>
    </div>
  );
}
