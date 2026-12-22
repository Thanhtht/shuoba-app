import type { ReactNode } from 'react';

/** Page title block with the divider line under it (mockups Admin-list / Admin-cohort). Bleeds to the edges of <main>. */
export function PageHeader({
  title,
  subtitle,
  back,
  actions,
}: {
  title: string;
  subtitle?: string;
  /** A "← Tất cả lớp" style link above the title. */
  back?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="-mx-6 mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-admin-divider px-6 pb-6 pt-8 md:-mx-12 md:px-12">
      <div>
        {back}
        <h1 className="text-[34px] font-semibold leading-[44px] text-admin-ink-table">{title}</h1>
        {subtitle && <p className="text-admin-ink-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex gap-3">{actions}</div>}
    </header>
  );
}

/** Table card with a soft shadow (DESIGN.md "admin-table"). */
export function TableCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xs bg-surface shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
      <div className="overflow-x-auto">{children}</div>
      {footer && <div className="border-t border-admin-divider px-5 py-4 text-admin-ink-secondary">{footer}</div>}
    </div>
  );
}

type Tone = 'ok' | 'warn' | 'info' | 'muted';
const TONE: Record<Tone, string> = {
  ok: 'bg-status-ok-bg text-status-ok-ink',
  warn: 'bg-status-warn-bg text-status-warn-ink',
  info: 'bg-status-info-bg text-status-info-ink',
  muted: 'bg-status-muted-bg text-status-muted-ink',
};

/** Tinted status pill (DESIGN.md "status-pill"). */
export function StatusPill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block rounded-sm px-2 py-0.5 text-xs font-medium ${TONE[tone]}`}>{children}</span>;
}

/** The pencil icon for the "Sửa" column; decorative, the row link carries the label. */
export function EditIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

/** Full-width white search strip under the page header (DESIGN.md "admin-search-strip"). */
export function SearchStrip({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="-mx-6 mb-6 flex h-14 items-center gap-3 bg-surface px-6 md:-mx-12 md:px-12">
      <span className="text-admin-icon">
        <SearchIcon />
      </span>
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full flex-1 bg-transparent text-[15px] placeholder:text-admin-ink-secondary focus:outline-none"
      />
    </div>
  );
}
