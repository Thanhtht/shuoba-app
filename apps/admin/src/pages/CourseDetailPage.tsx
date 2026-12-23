import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import type { LessonRow } from '@shuoba/shared';
import { useApi } from '../auth/AuthProvider.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { LessonFormDialog } from '../components/LessonFormDialog.tsx';
import { primaryButtonClass } from '../components/Modal.tsx';
import { OrderButtons } from '../components/OrderButtons.tsx';
import { EditIcon, PageHeader, StatusPill, TableCard } from '../components/page.tsx';
import { useToast } from '../components/Toast.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { moveId } from '../lib/order.ts';
import { publishText } from '../lib/publishText.ts';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; lesson: LessonRow }
  | { kind: 'publish'; lesson: LessonRow; body: string }
  | { kind: 'hide' | 'show' | 'delete'; lesson: LessonRow }
  | null;

const TONE = { draft: 'info', published: 'ok', hidden: 'muted' } as const;

/** A02 course detail: the ordered lessons with counts of videos, words and questions, and their status (E02-REQ-07). */
export function CourseDetailPage() {
  const { courseId = '' } = useParams();
  const api = useApi();
  const queryClient = useQueryClient();
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => api.listCourses() });
  const lessons = useQuery({ queryKey: ['lessons', courseId], queryFn: () => api.listLessons(courseId) });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [problem, setProblem] = useState<string>();
  const { show, toast } = useToast();

  const course = courses.data?.find((c) => c.id === courseId);
  const items = lessons.data ?? [];

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
      queryClient.invalidateQueries({ queryKey: ['lesson'] }),
      queryClient.invalidateQueries({ queryKey: ['audit'] }),
    ]);
  }

  async function move(index: number, delta: -1 | 1) {
    setProblem(undefined);
    try {
      await api.reorderLessons(courseId, moveId(items.map((l) => l.id), index, delta));
      show(vi.courseDetail.toastOrder);
    } catch (e) {
      setProblem(errorText(e));
    } finally {
      await refresh();
    }
  }

  /** Reads the lesson first, so the dialog gives the same reminders as on the lesson page (E02-REQ-49, 57, 58). */
  async function openPublish(lesson: LessonRow) {
    setProblem(undefined);
    try {
      const content = await queryClient.fetchQuery({ queryKey: ['lesson', lesson.id], queryFn: () => api.getLessonContent(lesson.id) });
      setDialog({ kind: 'publish', lesson, body: publishText(content) });
    } catch (e) {
      setProblem(errorText(e));
    }
  }

  async function changeStatus(lesson: LessonRow, status: 'published' | 'hidden', toastText: string) {
    await api.setLessonStatus(lesson.id, status);
    await refresh();
    show(toastText);
  }

  if (courses.isSuccess && !course) {
    return (
      <div>
        <PageHeader title={vi.courseDetail.notFound} back={<Link to="/courses" className="text-sm text-brand-red">{vi.courseDetail.back}</Link>} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={course?.name ?? vi.common.loading}
        {...(course?.short_description ? { subtitle: course.short_description } : {})}
        back={
          <Link to="/courses" className="text-sm text-brand-red">
            {vi.courseDetail.back}
          </Link>
        }
        actions={
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'create' })}>
            {vi.courseDetail.addLesson}
          </button>
        }
      />

      <div className="mb-4">
        <h2 className="text-lg font-semibold">{vi.courseDetail.lessons}</h2>
        <p className="text-admin-ink-secondary">{vi.courseDetail.lessonsSubtitle}</p>
      </div>

      {lessons.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
      {lessons.isError && (
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void lessons.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      )}
      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {problem}
        </p>
      )}
      {lessons.isSuccess && items.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <p className="mb-4 text-lg">{vi.courseDetail.empty}</p>
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'create' })}>
            {vi.courseDetail.addLesson}
          </button>
        </div>
      )}
      {lessons.isSuccess && items.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.order}</th>
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.name}</th>
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.videos}</th>
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.words}</th>
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.questions}</th>
                <th className="px-5 py-4 font-normal">{vi.courseDetail.columns.status}</th>
                <th className="px-5 py-4" />
                <th className="px-5 py-4 text-center font-normal">{vi.courseDetail.columns.edit}</th>
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {items.map((lesson, index) => (
                <tr key={lesson.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-admin-ink-secondary">{index + 1}</span>
                      <OrderButtons
                        name={lesson.name}
                        upLabel={vi.courseDetail.moveUp}
                        downLabel={vi.courseDetail.moveDown}
                        canMoveUp={index > 0}
                        canMoveDown={index < items.length - 1}
                        onMove={(delta) => void move(index, delta)}
                      />
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Link to={`/courses/${courseId}/lessons/${lesson.id}`} className="block font-medium text-admin-ink">
                      {lesson.name}
                    </Link>
                    {lesson.short_description && <div className="text-xs text-admin-ink-secondary">{lesson.short_description}</div>}
                  </td>
                  <td className="px-5 py-3">{lesson.video_count}</td>
                  <td className="px-5 py-3">{lesson.word_count}</td>
                  <td className="px-5 py-3">{lesson.question_count}</td>
                  <td className="px-5 py-3">
                    <StatusPill tone={TONE[lesson.status]}>{vi.courseDetail.status[lesson.status]}</StatusPill>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <span className="flex justify-end gap-4">
                      {lesson.status === 'draft' && (
                        <>
                          <button type="button" className="text-brand-red" aria-label={`${vi.courseDetail.publish} ${lesson.name}`} onClick={() => void openPublish(lesson)}>
                            {vi.courseDetail.publish}
                          </button>
                          {lesson.first_published_at === null && (
                            <button type="button" className="text-brand-red" aria-label={`${vi.courseDetail.delete} ${lesson.name}`} onClick={() => setDialog({ kind: 'delete', lesson })}>
                              {vi.courseDetail.delete}
                            </button>
                          )}
                        </>
                      )}
                      {lesson.status === 'published' && (
                        <button type="button" className="text-brand-red" aria-label={`${vi.courseDetail.hide} ${lesson.name}`} onClick={() => setDialog({ kind: 'hide', lesson })}>
                          {vi.courseDetail.hide}
                        </button>
                      )}
                      {lesson.status === 'hidden' && (
                        <button type="button" className="text-brand-red" aria-label={`${vi.courseDetail.show} ${lesson.name}`} onClick={() => setDialog({ kind: 'show', lesson })}>
                          {vi.courseDetail.show}
                        </button>
                      )}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-center text-admin-icon">
                    <button type="button" aria-label={`${vi.courseDetail.edit} ${lesson.name}`} className="inline-flex p-1" onClick={() => setDialog({ kind: 'edit', lesson })}>
                      <EditIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {(dialog?.kind === 'create' || dialog?.kind === 'edit') && (
        <LessonFormDialog
          courseId={courseId}
          {...(dialog.kind === 'edit' ? { lesson: dialog.lesson } : {})}
          onClose={() => setDialog(null)}
          onSaved={(kind) => {
            setDialog(null);
            show(kind === 'created' ? vi.courseDetail.toastCreated : vi.courseDetail.toastSaved);
          }}
        />
      )}
      {dialog?.kind === 'publish' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.publishTitle, { name: dialog.lesson.name })}
          body={dialog.body}
          confirmLabel={vi.courseDetail.publishConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await changeStatus(dialog.lesson, 'published', vi.courseDetail.toastPublished);
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'hide' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.hideTitle, { name: dialog.lesson.name })}
          body={vi.courseDetail.hideBody}
          confirmLabel={vi.courseDetail.hideConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await changeStatus(dialog.lesson, 'hidden', vi.courseDetail.toastHidden);
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'show' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.showTitle, { name: dialog.lesson.name })}
          body={vi.courseDetail.showBody}
          confirmLabel={vi.courseDetail.showConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await changeStatus(dialog.lesson, 'published', vi.courseDetail.toastShown);
            setDialog(null);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.deleteTitle, { name: dialog.lesson.name })}
          body={vi.courseDetail.deleteBody}
          confirmLabel={vi.courseDetail.deleteConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await api.deleteDraftLesson(dialog.lesson.id);
            await refresh();
            setDialog(null);
            show(vi.courseDetail.toastDeleted);
          }}
        />
      )}
      {toast}
    </div>
  );
}
