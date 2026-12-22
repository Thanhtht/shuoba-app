import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { LessonQuestion, LessonStatus } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { moveId } from '../lib/order.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { primaryButtonClass } from './Modal.tsx';
import { OrderButtons } from './OrderButtons.tsx';
import { QuestionFormDialog } from './QuestionFormDialog.tsx';
import { TableCard } from './page.tsx';

type Dialog = { kind: 'add' } | { kind: 'edit' | 'delete'; question: LessonQuestion } | null;

/** Below this many questions a learner must answer all of them correctly: 80% to pass (E02-REQ-57). */
export const ALL_CORRECT_BELOW = 5;

/**
 * The Câu hỏi tab of a lesson (A03 tab, A04 editor): list, add, edit, order, delete (E02-REQ-53..59). The correct
 * answer is read from the answer-key table, which only teachers can read (BR-09); the lesson content itself never has it.
 */
export function QuestionsPanel({
  lessonId,
  courseId,
  lessonStatus,
  questions,
  onToast,
}: {
  lessonId: string;
  courseId: string;
  lessonStatus: LessonStatus;
  questions: LessonQuestion[];
  onToast: (text: string) => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [problem, setProblem] = useState<string>();
  const ids = questions.map((q) => q.id);
  const keys = useQuery({
    queryKey: ['question-keys', lessonId, ids.join(',')],
    queryFn: () => api.listQuestionKeys(ids),
    enabled: ids.length > 0,
  });

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] }),
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
      queryClient.invalidateQueries({ queryKey: ['question-keys', lessonId] }),
    ]);
  }

  async function move(index: number, delta: -1 | 1) {
    setProblem(undefined);
    try {
      await api.reorderQuestions(lessonId, moveId(ids, index, delta));
      await refresh();
      onToast(vi.questions.orderSaved);
    } catch (error) {
      setProblem(errorText(error));
      await refresh();
    }
  }

  function correctText(question: LessonQuestion): string {
    const key = keys.data?.[question.id];
    const answer = key ? question.answers.find((a) => a.id === key) : undefined;
    return answer ? answer.text : keys.isPending ? vi.common.loading : vi.questions.keyHidden;
  }

  const deletingLast = dialog?.kind === 'delete' && questions.length === 1 && lessonStatus === 'published';

  return (
    <section aria-label={vi.questions.title}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="mb-1 text-lg font-semibold">{vi.questions.title}</h2>
          <p className="max-w-xl text-admin-ink-secondary">{vi.questions.hint}</p>
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'add' })}>
          {vi.questions.add}
        </button>
      </div>

      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {problem}
        </p>
      )}

      {questions.length === 0 && (
        <div className="mb-4 rounded-sm bg-status-info-bg p-4 text-status-info-ink">
          <p className="font-medium">{vi.questions.noQuizTitle}</p>
          <p>{vi.questions.noQuizBody}</p>
        </div>
      )}
      {questions.length > 0 && questions.length < ALL_CORRECT_BELOW && (
        <div className="mb-4 rounded-sm bg-status-warn-bg p-4 text-status-warn-ink">
          <p className="font-medium">{vi.questions.fewTitle}</p>
          <p>{fill(vi.questions.fewBody, { n: String(questions.length) })}</p>
        </div>
      )}

      {questions.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'add' })}>
            {vi.questions.empty}
          </button>
        </div>
      )}

      {questions.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.questions.columns.order}</th>
                <th className="px-5 py-4 font-normal">{vi.questions.columns.question}</th>
                <th className="px-5 py-4 font-normal">{vi.questions.columns.correct}</th>
                <th className="whitespace-nowrap px-5 py-4 font-normal">{vi.questions.columns.answers}</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {questions.map((question, index) => (
                <tr key={question.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-admin-ink-secondary">{index + 1}</span>
                      <OrderButtons
                        name={`${index + 1}`}
                        upLabel={vi.questions.moveUp}
                        downLabel={vi.questions.moveDown}
                        canMoveUp={index > 0}
                        canMoveDown={index < questions.length - 1}
                        onMove={(delta) => void move(index, delta)}
                      />
                    </div>
                  </td>
                  <td className="max-w-[420px] px-5 py-3 font-medium text-admin-ink">{question.text}</td>
                  <td className="max-w-[260px] px-5 py-3 text-status-ok-ink">{correctText(question)}</td>
                  <td className="px-5 py-3">{question.answers.length}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="flex justify-end gap-4 whitespace-nowrap">
                      <button type="button" className="text-brand-red" aria-label={`${vi.questions.edit} ${index + 1}`} onClick={() => setDialog({ kind: 'edit', question })}>
                        {vi.questions.edit}
                      </button>
                      <button type="button" className="text-brand-red" aria-label={`${vi.questions.remove} ${index + 1}`} onClick={() => setDialog({ kind: 'delete', question })}>
                        {vi.questions.remove}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {dialog?.kind === 'add' && (
        <QuestionFormDialog
          lessonId={lessonId}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            void refresh();
            onToast(vi.questions.savedToast);
          }}
        />
      )}
      {dialog?.kind === 'edit' && (
        <QuestionFormDialog
          lessonId={lessonId}
          question={dialog.question}
          {...(keys.data?.[dialog.question.id] ? { correctAnswerId: keys.data[dialog.question.id] } : {})}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            void refresh();
            onToast(vi.questions.savedToast);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={deletingLast ? vi.questions.deleteLastTitle : vi.questions.deleteTitle}
          body={deletingLast ? vi.questions.deleteLastBody : vi.questions.deleteBody}
          confirmLabel={vi.questions.deleteConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await api.deleteQuestion(dialog.question.id);
            await refresh();
            setDialog(null);
            onToast(vi.questions.deletedToast);
          }}
        />
      )}
    </section>
  );
}
