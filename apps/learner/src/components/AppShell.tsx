import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { primaryButtonClass } from './ui.tsx';

function BookIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z" />
      <path d="M12 6.5v13" />
    </svg>
  );
}

function CardsIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3.5" width="11" height="13" rx="2" />
      <path d="M6.5 7.5H6a2 2 0 0 0-2 2V19a1.5 1.5 0 0 0 1.5 1.5H15a2 2 0 0 0 2-2v-.5" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c.8-3.6 3.7-5.5 7.5-5.5s6.7 1.9 7.5 5.5" />
    </svg>
  );
}

function Tab({ to, end, label, icon }: { to: string; end?: boolean; label: string; icon: ReactNode }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="flex min-h-11 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold text-ink-secondary"
    >
      {({ isActive }) => (
        <>
          <span className={`flex h-9 w-16 items-center justify-center rounded-md ${isActive ? 'bg-tint-red text-brand-red' : ''}`}>{icon}</span>
          <span className={isActive ? 'text-brand-red' : ''}>{label}</span>
        </>
      )}
    </NavLink>
  );
}

/**
 * Bottom tab bar of DESIGN.md (76 px) around every screen after login (EXPERIENCE.md, Information architecture). The
 * "Ôn từ vựng" tab opens the word review (S12, epic 3 story 3). The content scrolls above the bar.
 */
export function AppShell() {
  const { status, retryRestore } = useAuth();
  return (
    <div className="mx-auto flex h-dvh w-full max-w-[430px] flex-col bg-surface">
      <div className="min-h-0 flex-1 overflow-y-auto">
        {status === 'offline' ? (
          <main className="px-4 pt-10">
            <div role="alert" className="rounded-md bg-surface-muted p-5 text-center">
              <h1 className="text-lg font-bold">{vi.offline.title}</h1>
              <p className="mt-2 text-ink-secondary">{vi.offline.body}</p>
              <button type="button" onClick={retryRestore} className={`${primaryButtonClass} mt-4`}>
                {vi.common.retry}
              </button>
            </div>
          </main>
        ) : (
          <Outlet />
        )}
      </div>
      <nav aria-label={vi.tabs.label} className="flex h-[76px] shrink-0 items-center bg-surface-muted px-2">
        <Tab to="/" end label={vi.tabs.courses} icon={<BookIcon />} />
        <Tab to="/review" label={vi.tabs.review} icon={<CardsIcon />} />
        <Tab to="/account" label={vi.tabs.account} icon={<UserIcon />} />
      </nav>
    </div>
  );
}
