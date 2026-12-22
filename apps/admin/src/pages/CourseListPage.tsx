import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import type { CourseRow } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { CourseFormDialog } from '../components/CourseFormDialog.tsx';
import { primaryButtonClass } from '../components/Modal.tsx';
import { EditIcon, PageHeader, StatusPill, TableCard } from '../components/page.tsx';
import { useToast } from '../components/Toast.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { moveId } from '../lib/order.ts';
import { OrderButtons } from '../components/OrderButtons.tsx';

type Dialog = { kind: 'create' } | { kind: 'edit'; course: CourseRow } | { kind: 'hide'; course: CourseRow } | null;

/** A01 course list: courses in display order with name, short description and status (E02-REQ-01). */
export function CourseListPage() {
  const api = useApi();
  const queryClient = useQueryClient();
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => api.listCourses() });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [problem, setProblem] = useState<string>();
  const { show, toast } = useToast();
  const items = courses.data ?? [];

  async function move(index: number, delta: -1 | 1) {
    setProblem(undefined);
    try {
      await api.reorderCourses(moveId(items.map((c) => c.id), index, delta));
      show(vi.courses.toastOrder);
    } catch (e) {
      setProblem(errorText(e));
    } finally {
      await queryClient.invalidateQueries({ queryKey: ['courses'] });
    }
  }

  async function setStatus(course: CourseRow, status: 'active' | 'hidden') {
    await api.setCourseStatus(course.id, status);
    await queryClient.invalidateQueries({ queryKey: ['courses'] });
    await queryClient.invalidateQueries({ queryKey: ['audit'] });
    show(status === 'hidden' ? vi.courses.toastHidden : vi.courses.toastShown);
  }

  return (
    <div>
      <PageHeader
        title={vi.courses.title}
        subtitle={vi.courses.subtitle}
        actions={
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'create' })}>
            {vi.courses.create}
          </button>
        }
      />

      {courses.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {courses.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void courses.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {problem}
        </p>
      )}
      {courses.isSuccess && items.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <p className="mb-4 text-lg">{vi.courses.empty}</p>
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'create' })}>
            {vi.courses.create}
          </button>
        </div>
      )}
      {courses.isSuccess && items.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.courses.columns.order}</th>
                <th className="px-5 py-4 font-normal">{vi.courses.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.courses.columns.status}</th>
                <th className="px-5 py-4" />
                <th className="px-5 py-4 text-center font-normal">{vi.courses.columns.edit}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {items.map((course, index) => (
                <tr key={course.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <OrderButtons
                      name={course.name}
                      upLabel={vi.courses.moveUp}
                      downLabel={vi.courses.moveDown}
                      canMoveUp={index > 0}
                      canMoveDown={index < items.length - 1}
                      onMove={(delta) => void move(index, delta)}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <Link to={`/courses/${course.id}`} className="block font-medium text-admin-ink">
                      {course.name}
                    </Link>
                    {course.short_description && <div className="text-xs text-admin-ink-secondary">{course.short_description}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill tone={course.status === 'active' ? 'ok' : 'muted'}>{vi.courses.status[course.status]}</StatusPill>
                  </td>
                  <td className="px-5 py-3 text-right">
                    {course.status === 'active' ? (
                      <button type="button" className="text-brand-red" aria-label={`${vi.courses.hide} ${course.name}`} onClick={() => setDialog({ kind: 'hide', course })}>
                        {vi.courses.hide}
                      </button>
                    ) : (
                      <button type="button" className="text-brand-red" aria-label={`${vi.courses.show} ${course.name}`} onClick={() => void setStatus(course, 'active')}>
                        {vi.courses.show}
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3 text-center text-admin-icon">
                    <button type="button" aria-label={`${vi.courses.edit} ${course.name}`} className="inline-flex p-1" onClick={() => setDialog({ kind: 'edit', course })}>
                      <EditIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {dialog?.kind === 'create' && (
        <CourseFormDialog
          onClose={() => setDialog(null)}
          onCreated={() => {
            setDialog(null);
            show(vi.courses.toastCreated);
          }}
        />
      )}
      {dialog?.kind === 'edit' && (
        <CourseFormDialog
          course={dialog.course}
          onClose={() => setDialog(null)}
          onCreated={() => {
            setDialog(null);
            show(vi.courses.toastSaved);
          }}
        />
      )}
      {dialog?.kind === 'hide' && (
        <ConfirmDialog
          title={fill(vi.courses.hideTitle, { name: dialog.course.name })}
          body={vi.courses.hideBody}
          confirmLabel={vi.courses.hideConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await setStatus(dialog.course, 'hidden');
            setDialog(null);
          }}
        />
      )}
      {toast}
    </div>
  );
}
