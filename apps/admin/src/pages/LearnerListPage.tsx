import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { AccountStatus } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { LearnerFormDialog } from '../components/LearnerFormDialog.tsx';
import { primaryButtonClass } from '../components/Modal.tsx';
import { OneTimePasswordDialog } from '../components/OneTimePasswordDialog.tsx';
import { EditIcon, PageHeader, SearchIcon, StatusPill, TableCard } from '../components/page.tsx';
import { fill, formatPhone, vi } from '../i18n/vi.ts';
import type { CreatedAccount } from '../lib/api.ts';

/** Removes accents and case so "nguyen" finds "Nguyễn". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
}

/** A05 learner list with search and filters (E01-REQ-28). */
export function LearnerListPage() {
  const api = useApi();
  const learners = useQuery({ queryKey: ['learners'], queryFn: () => api.listLearners() });
  const cohorts = useQuery({ queryKey: ['cohorts'], queryFn: () => api.listCohorts() });
  const [search, setSearch] = useState('');
  const [cohortId, setCohortId] = useState('');
  const [status, setStatus] = useState<'' | AccountStatus>('');
  const [dialog, setDialog] = useState(false);
  // Held only in memory: the one-time password is shown once (BR-05).
  const [created, setCreated] = useState<CreatedAccount | null>(null);

  const items = learners.data ?? [];
  const shown = useMemo(() => {
    const needle = fold(search.trim());
    return items.filter(({ learner, cohorts: own }) => {
      if (status && learner.status !== status) return false;
      if (cohortId && !own.some((c) => c.id === cohortId)) return false;
      if (!needle) return true;
      return [learner.full_name, learner.username, learner.phone ?? ''].some((v) => fold(v).includes(needle));
    });
  }, [items, search, cohortId, status]);

  const filterSelect = 'cursor-pointer appearance-none bg-transparent font-medium text-brand-red focus:outline-none';

  return (
    <div>
      <PageHeader title={vi.learners.title} />

      <div className="-mx-6 mb-6 flex h-14 items-center gap-3 bg-surface px-6 md:-mx-12 md:px-12">
        <span className="text-admin-icon">
          <SearchIcon />
        </span>
        <input
          type="search"
          aria-label={vi.learners.search}
          placeholder={vi.learners.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-full flex-1 bg-transparent text-[15px] placeholder:text-admin-ink-secondary focus:outline-none"
        />
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button type="button" className={primaryButtonClass} onClick={() => setDialog(true)}>
          {vi.learners.add}
        </button>
        <div className="flex items-center gap-2 text-admin-ink-secondary">
          <label>
            {vi.learners.filterCohort}:{' '}
            <select aria-label={vi.learners.columns.cohorts} value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={filterSelect}>
              <option value="">{vi.learners.allCohorts}</option>
              {(cohorts.data ?? []).map(({ cohort }) => (
                <option key={cohort.id} value={cohort.id}>
                  {cohort.name}
                </option>
              ))}
            </select>
          </label>
          <span aria-hidden="true">·</span>
          <label>
            {vi.learners.filterStatus}:{' '}
            <select
              aria-label={vi.learners.columns.status}
              value={status}
              onChange={(e) => setStatus(e.target.value as '' | AccountStatus)}
              className={filterSelect}
            >
              <option value="">{vi.learners.allStatuses}</option>
              <option value="active">{vi.learners.status.active}</option>
              <option value="locked">{vi.learners.status.locked}</option>
              <option value="anonymized">{vi.learners.status.anonymized}</option>
            </select>
          </label>
        </div>
      </div>

      {learners.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {learners.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void learners.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {learners.isSuccess && items.length === 0 && <p className="rounded-sm bg-surface p-8 text-center">{vi.learners.empty}</p>}
      {learners.isSuccess && items.length > 0 && shown.length === 0 && (
        <p className="rounded-sm bg-surface p-8 text-center">{vi.learners.noMatch}</p>
      )}
      {shown.length > 0 && (
        <TableCard footer={fill(vi.learners.count, { count: String(shown.length) })}>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.learners.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.phone}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.cohorts}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.status}</th>
                <th className="px-5 py-4 text-center font-normal">{vi.learners.edit}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {shown.map(({ learner, cohorts: own }) => (
                <tr key={learner.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <Link to={`/learners/${learner.id}`} className="block font-medium text-admin-ink">
                      {learner.full_name}
                    </Link>
                    <div className="text-xs text-admin-ink-secondary">{learner.username}</div>
                  </td>
                  <td className="px-5 py-3">{formatPhone(learner.phone)}</td>
                  <td className="px-5 py-3">{own.length ? own.map((c) => c.name).join(', ') : vi.learners.noCohort}</td>
                  <td className="px-5 py-3">
                    <StatusPill tone={learner.status === 'active' ? 'ok' : learner.status === 'locked' ? 'warn' : 'muted'}>
                      {vi.learners.status[learner.status]}
                    </StatusPill>
                  </td>
                  <td className="px-5 py-3 text-center text-admin-icon">
                    <Link to={`/learners/${learner.id}`} aria-label={`${vi.learners.edit} ${learner.full_name}`} className="inline-flex p-1">
                      <EditIcon />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {dialog && (
        <LearnerFormDialog
          onClose={() => setDialog(false)}
          onCreated={(account) => {
            setDialog(false);
            setCreated(account);
          }}
        />
      )}
      {created && <OneTimePasswordDialog account={created} onClose={() => setCreated(null)} />}
    </div>
  );
}
