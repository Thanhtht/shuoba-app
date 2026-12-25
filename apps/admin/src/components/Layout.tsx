import type { ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { secondaryButtonClass } from './Modal.tsx';
import { UploadsProvider } from './UploadsProvider.tsx';

type Dot = 'yellow' | 'green' | 'grey';
const DOT_CLASS: Record<Dot, string> = {
  yellow: 'border-admin-dot-yellow',
  green: 'border-admin-dot-green',
  grey: 'border-admin-dot-grey',
};

/** Small line icons for the sidebar groups (colors: admin-icon, brand red when the group is active). */
function GroupIcon({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function NavGroup({ title, icon, active, children }: { title: string; icon: ReactNode; active: boolean; children: ReactNode }) {
  return (
    <div className="mb-2">
      <div className={`flex items-center gap-3 px-3 py-3 text-sm font-medium ${active ? 'text-brand-red' : 'text-admin-ink'}`}>
        <span className={active ? 'text-brand-red' : 'text-admin-icon'}>{icon}</span>
        {title}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function NavItem({ to, end, dot, alsoActiveUnder, children }: { to: string; end?: boolean; dot: Dot; alsoActiveUnder?: string; children: ReactNode }) {
  const { pathname } = useLocation();
  const under = alsoActiveUnder !== undefined && pathname.startsWith(alsoActiveUnder);
  return (
    <NavLink
      to={to}
      end={end ?? false}
      className={({ isActive }) =>
        `flex items-center gap-3 rounded-md py-2 pl-[22px] pr-3 text-sm ${isActive || under ? 'bg-tint-red font-medium text-brand-red' : 'text-admin-ink-table'}`
      }
    >
      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full border-2 ${DOT_CLASS[dot]}`} />
      {children}
    </NavLink>
  );
}

/** Admin shell: left sidebar (DESIGN.md "admin-sidebar") and the page content. */
export function Layout() {
  const { account, logout } = useAuth();
  const { pathname } = useLocation();
  // The group of the page the teacher is on turns red (mockups Admin-list, Admin-cohort).
  const inContent = pathname.startsWith('/courses');
  const inSystem = pathname.startsWith('/admins') || pathname.startsWith('/audit') || pathname.startsWith('/password');
  const inLearners = !inContent && !inSystem;
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex w-full shrink-0 flex-col bg-surface shadow-[6px_0_18px_rgba(0,0,0,0.06)] md:w-64">
        <div className="flex items-center gap-3 px-6 pb-4 pt-6">
          <img src="/logo.png" alt="" width={32} height={32} className="rounded-full" />
          <span className="text-xl font-semibold text-brand-red">{vi.appName}</span>
        </div>
        {account && (
          <div className="flex items-center gap-3 px-6 pb-6 pt-2">
            <div aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tint-yellow font-semibold text-status-warn-ink">
              {account.full_name.trim().split(/\s+/).pop()?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate font-medium">{account.full_name}</div>
              <div className="text-xs text-admin-ink-secondary">{vi.roles[account.role]}</div>
            </div>
          </div>
        )}
        <nav aria-label={vi.nav.groupLearners} className="flex-1 px-3">
          <NavGroup
            title={vi.nav.groupLearners}
            active={inLearners}
            icon={
              <GroupIcon>
                <circle cx="9" cy="8" r="3.5" />
                <path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5" />
                <path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .6 3.2 2.3 3.5 5.2" />
              </GroupIcon>
            }
          >
            <NavItem to="/" end dot="yellow" alsoActiveUnder="/cohorts/">
              {vi.nav.cohorts}
            </NavItem>
            <NavItem to="/learners" dot="green">
              {vi.nav.learners}
            </NavItem>
          </NavGroup>
          <NavGroup
            title={vi.nav.groupContent}
            active={inContent}
            icon={
              <GroupIcon>
                <path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5v-13z" />
                <path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5v-13z" />
              </GroupIcon>
            }
          >
            <NavItem to="/courses" dot="yellow">
              {vi.nav.courses}
            </NavItem>
          </NavGroup>
          <NavGroup
            title={vi.nav.groupSystem}
            active={inSystem}
            icon={
              <GroupIcon>
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
              </GroupIcon>
            }
          >
            {account?.role === 'super_admin' && (
              <NavItem to="/admins" dot="grey">
                {vi.nav.admins}
              </NavItem>
            )}
            <NavItem to="/audit" dot="grey">
              {vi.nav.audit}
            </NavItem>
            <NavItem to="/password" dot="grey">
              {vi.nav.changePassword}
            </NavItem>
          </NavGroup>
        </nav>
        <div className="border-t border-admin-divider px-6 py-4">
          <div className="mb-2 text-xs text-admin-ink-secondary">{account?.username}</div>
          <button type="button" onClick={() => void logout()} className={`${secondaryButtonClass} w-full`}>
            {vi.nav.logout}
          </button>
        </div>
      </aside>
      <main className="flex-1 px-6 pb-12 md:px-12">
        <UploadsProvider>
          <Outlet />
        </UploadsProvider>
      </main>
    </div>
  );
}
