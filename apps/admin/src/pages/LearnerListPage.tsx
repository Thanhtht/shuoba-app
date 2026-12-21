import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { AccountStatus } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { inputClass } from '../components/Modal.tsx';
import { vi } from '../i18n/vi.ts';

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

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[34px] font-semibold leading-[44px]">{vi.learners.title}</h1>
        <p className="text-admin-ink-secondary">{vi.learners.subtitle}</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label={vi.learners.search}
          placeholder={vi.learners.search}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} max-w-[360px]`}
        />
        <select aria-label={vi.learners.columns.cohorts} value={cohortId} onChange={(e) => setCohortId(e.target.value)} className={`${inputClass} max-w-[220px]`}>
          <option value="">{vi.learners.allCohorts}</option>
          {(cohorts.data ?? []).map(({ cohort }) => (
            <option key={cohort.id} value={cohort.id}>
              {cohort.name}
            </option>
          ))}
        </select>
        <select
          aria-label={vi.learners.columns.status}
          value={status}
          onChange={(e) => setStatus(e.target.value as '' | AccountStatus)}
          className={`${inputClass} max-w-[220px]`}
        >
          <option value="">{vi.learners.allStatuses}</option>
          <option value="active">{vi.learners.status.active}</option>
          <option value="locked">{vi.learners.status.locked}</option>
          <option value="anonymized">{vi.learners.status.anonymized}</option>
        </select>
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
        <div className="overflow-x-auto rounded-xs bg-surface">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.learners.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.username}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.phone}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.cohorts}</th>
                <th className="px-5 py-4 font-normal">{vi.learners.columns.status}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {shown.map(({ learner, cohorts: own }) => (
                <tr key={learner.id} className="border-t border-admin-divider">
                  <td className="px-5 py-4 font-medium text-admin-ink">
                    <Link to={`/learners/${learner.id}`} className="text-brand-red">
                      {learner.full_name}
                    </Link>
                  </td>
                  <td className="px-5 py-4">{learner.username}</td>
                  <td className="px-5 py-4">{learner.phone ?? '—'}</td>
                  <td className="px-5 py-4">{own.length ? own.map((c) => c.name).join(', ') : vi.learners.noCohort}</td>
                  <td className="px-5 py-4">{vi.learners.status[learner.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
