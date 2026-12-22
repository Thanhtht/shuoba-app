import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useApi, useAuth } from '../auth/AuthProvider.tsx';
import { AdminFormDialog } from '../components/AdminFormDialog.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { primaryButtonClass } from '../components/Modal.tsx';
import { OneTimePasswordDialog } from '../components/OneTimePasswordDialog.tsx';
import { PageHeader, StatusPill, TableCard } from '../components/page.tsx';
import { fill, vi } from '../i18n/vi.ts';
import type { AdminListItem, CreatedAccount } from '../lib/api.ts';

type Dialog = { kind: 'lock' | 'unlock' | 'reset'; admin: AdminListItem } | { kind: 'create' } | null;

/** A11 "Tài khoản quản trị": the center owner creates, locks and resets teacher accounts (E01-REQ-36, E01-REQ-44). */
export function AdminAccountsPage() {
  const api = useApi();
  const { account } = useAuth();
  const queryClient = useQueryClient();
  const admins = useQuery({ queryKey: ['admins'], queryFn: () => api.listAdmins() });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [issued, setIssued] = useState<{ account: CreatedAccount; created: boolean } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['admins'] }),
      queryClient.invalidateQueries({ queryKey: ['audit'] }),
    ]);
  }

  async function changeStatus(admin: AdminListItem, status: 'active' | 'locked') {
    await api.setAccountStatus(admin.id, status);
    await refresh();
    setDialog(null);
    setToast(vi.admins.toastDone);
  }

  return (
    <div>
      <PageHeader
        title={vi.admins.title}
        subtitle={vi.admins.subtitle}
        actions={
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'create' })}>
            {vi.admins.create}
          </button>
        }
      />

      {admins.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {admins.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void admins.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {admins.isSuccess && admins.data.length === 0 && <p className="rounded-sm bg-surface p-8 text-center">{vi.admins.empty}</p>}
      {admins.isSuccess && admins.data.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.admins.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.admins.columns.username}</th>
                <th className="px-5 py-4 font-normal">{vi.admins.columns.role}</th>
                <th className="px-5 py-4 font-normal">{vi.admins.columns.status}</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {admins.data.map((admin) => (
                <tr key={admin.id} className="border-t border-admin-divider">
                  <td className="px-5 py-4 font-medium text-admin-ink">{admin.full_name}</td>
                  <td className="px-5 py-4">{admin.username}</td>
                  <td className="px-5 py-4">{vi.roles[admin.role]}</td>
                  <td className="px-5 py-4">
                    <StatusPill tone={admin.status === 'active' ? 'ok' : admin.status === 'locked' ? 'warn' : 'muted'}>
                      {vi.admins.status[admin.status] ?? admin.status}
                    </StatusPill>
                  </td>
                  <td className="px-5 py-4 text-right">
                    {admin.id !== account?.id && admin.status !== 'anonymized' && (
                      <span className="flex justify-end gap-4">
                        <button
                          type="button"
                          className="text-brand-red"
                          aria-label={`${vi.admins.resetPassword} ${admin.full_name}`}
                          onClick={() => setDialog({ kind: 'reset', admin })}
                        >
                          {vi.admins.resetPassword}
                        </button>
                        {admin.status === 'locked' ? (
                          <button
                            type="button"
                            className="text-brand-red"
                            aria-label={`${vi.admins.unlock} ${admin.full_name}`}
                            onClick={() => setDialog({ kind: 'unlock', admin })}
                          >
                            {vi.admins.unlock}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="text-brand-red"
                            aria-label={`${vi.admins.lock} ${admin.full_name}`}
                            onClick={() => setDialog({ kind: 'lock', admin })}
                          >
                            {vi.admins.lock}
                          </button>
                        )}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {dialog?.kind === 'create' && (
        <AdminFormDialog
          onClose={() => setDialog(null)}
          onCreated={(created) => {
            void refresh();
            setDialog(null);
            setIssued({ account: created, created: true });
          }}
        />
      )}
      {dialog?.kind === 'lock' && (
        <ConfirmDialog
          title={fill(vi.admins.lockTitle, { name: dialog.admin.full_name })}
          body={vi.admins.lockBody}
          onCancel={() => setDialog(null)}
          onConfirm={() => changeStatus(dialog.admin, 'locked')}
        />
      )}
      {dialog?.kind === 'unlock' && (
        <ConfirmDialog
          title={fill(vi.admins.unlockTitle, { name: dialog.admin.full_name })}
          body={vi.admins.unlockBody}
          onCancel={() => setDialog(null)}
          onConfirm={() => changeStatus(dialog.admin, 'active')}
        />
      )}
      {dialog?.kind === 'reset' && (
        <ConfirmDialog
          title={fill(vi.admins.resetTitle, { name: dialog.admin.full_name })}
          body={vi.admins.resetBody}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            const result = await api.resetPassword(dialog.admin.id);
            await refresh();
            setDialog(null);
            setIssued({ account: result, created: false });
          }}
        />
      )}
      {issued && (
        <OneTimePasswordDialog
          account={issued.account}
          title={issued.created ? vi.admins.created.title : vi.resetDialog.title}
          intro={issued.created ? vi.admins.created.intro : vi.resetDialog.intro}
          closeLabel={vi.admins.created.close}
          onClose={() => setIssued(null)}
        />
      )}
      {toast && (
        <div role="status" className="fixed right-6 top-6 z-50 rounded-sm bg-admin-ink px-4 py-3 text-white">
          {toast}
        </div>
      )}
    </div>
  );
}
