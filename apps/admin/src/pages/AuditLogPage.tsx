import { useQuery } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { formatDateTime, vi } from '../i18n/vi.ts';

/** Read-only list of the latest actions of teachers (E01-REQ-37). */
export function AuditLogPage() {
  const api = useApi();
  const audit = useQuery({ queryKey: ['audit'], queryFn: () => api.listAuditLog() });
  return (
    <div>
      <div className="mb-6">
        <h1 className="text-[34px] font-semibold leading-[44px]">{vi.audit.title}</h1>
        <p className="text-admin-ink-secondary">{vi.audit.subtitle}</p>
      </div>
      {audit.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {audit.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void audit.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {audit.isSuccess && audit.data.length === 0 && <p className="rounded-sm bg-surface p-8 text-center">{vi.audit.empty}</p>}
      {audit.isSuccess && audit.data.length > 0 && (
        <div className="overflow-x-auto rounded-xs bg-surface">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.audit.columns.time}</th>
                <th className="px-5 py-4 font-normal">{vi.audit.columns.teacher}</th>
                <th className="px-5 py-4 font-normal">{vi.audit.columns.action}</th>
                <th className="px-5 py-4 font-normal">{vi.audit.columns.learner}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {audit.data.map((row) => (
                <tr key={row.id} className="border-t border-admin-divider">
                  <td className="px-5 py-4">{formatDateTime(row.created_at)}</td>
                  <td className="px-5 py-4 font-medium text-admin-ink">{row.actor_name ?? vi.audit.unknown}</td>
                  <td className="px-5 py-4">{vi.audit.actions[row.action] ?? row.action}</td>
                  <td className="px-5 py-4">{row.target_name ?? vi.audit.unknown}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
