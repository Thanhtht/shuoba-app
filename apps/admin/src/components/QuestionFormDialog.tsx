import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { LessonQuestion } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { MAX_ANSWERS, MIN_ANSWERS, validateQuestion, type QuestionErrors } from '../lib/questions.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

const f = vi.questions.form;

/**
 * Question editor (A04, E02-REQ-53, 54): the question, 2 to 4 answers and one correct answer. Errors show next to the
 * field they belong to. `correctAnswerId` is what the teacher saved before; it is empty when the key could not be read.
 */
export function QuestionFormDialog({
  lessonId,
  question,
  correctAnswerId,
  explanation: savedExplanation,
  onClose,
  onSaved,
}: {
  lessonId: string;
  question?: LessonQuestion;
  correctAnswerId?: string;
  /** The saved explanation; absent when the key could not be read, so saving then keeps the stored text. */
  explanation?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const api = useApi();
  const [text, setText] = useState(question?.text ?? '');
  const [answers, setAnswers] = useState<string[]>(question ? question.answers.map((a) => a.text) : ['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState<number | null>(() => {
    if (!question || !correctAnswerId) return null;
    const index = question.answers.findIndex((a) => a.id === correctAnswerId);
    return index >= 0 ? index : null;
  });
  const [explanation, setExplanation] = useState(savedExplanation ?? '');
  const [errors, setErrors] = useState<QuestionErrors | null>(null);
  const [formError, setFormError] = useState<string>();

  const save = useMutation({
    mutationFn: () => api.saveQuestion(lessonId, question?.id ?? null, { text: text.trim(), answers: answers.map((a) => a.trim()), correctIndex: correctIndex ?? 0, ...(question && savedExplanation === undefined ? {} : { explanation: explanation.trim() }) }),
    onSuccess: onSaved,
    onError: (error) => setFormError(errorText(error)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const found = validateQuestion({ text, answers, correctIndex });
    setErrors(found);
    if (!found) save.mutate();
  }

  function setAnswer(index: number, value: string) {
    setAnswers((list) => list.map((a, i) => (i === index ? value : a)));
  }

  function removeAnswer(index: number) {
    setAnswers((list) => list.filter((_, i) => i !== index));
    // The correct mark follows its answer; removing the correct answer clears the mark.
    setCorrectIndex((current) => (current === null ? null : current === index ? null : current > index ? current - 1 : current));
  }

  const dirty = explanation !== (savedExplanation ?? '') || text !== (question?.text ?? '') || answers.join('\u0000') !== (question ? question.answers.map((a) => a.text).join('\u0000') : ['', '', '', ''].join('\u0000'));

  return (
    <Modal title={question ? f.editTitle : f.addTitle} onClose={onClose} dirty={dirty && !save.isPending}>
      <form onSubmit={submit} noValidate>
        <Field id="question-text" label={f.text} hint={f.textHint} error={errors?.text ? f.errors.text : undefined}>
          <textarea
            id="question-text"
            rows={3}
            className={`${inputClass} h-auto py-2`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-invalid={errors?.text ? true : undefined}
          />
        </Field>

        <Field id="question-explanation" label={f.explanation} hint={f.explanationHint}>
          <textarea
            id="question-explanation"
            rows={3}
            className={`${inputClass} h-auto py-2`}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
          />
        </Field>

        <fieldset className="mt-6">
          <legend className="mb-2 text-xs font-medium text-admin-ink-secondary">{f.answers}</legend>
          <div className="flex flex-col gap-3">
            {answers.map((answer, index) => {
              const problem = errors?.answers[index];
              const id = `question-answer-${index}`;
              return (
                <div key={index} className="flex items-start gap-3">
                  <label className="mt-[29px] flex shrink-0 cursor-pointer items-center gap-2 text-sm text-admin-ink-secondary">
                    <input
                      type="radio"
                      name="correct-answer"
                      className="size-4 accent-brand-red"
                      checked={correctIndex === index}
                      onChange={() => setCorrectIndex(index)}
                      aria-label={fill(f.markCorrect, { n: String(index + 1) })}
                    />
                    {f.correct}
                  </label>
                  <div className="min-w-0 flex-1">
                    <Field
                      id={id}
                      label={fill(f.answer, { n: String(index + 1) })}
                      error={problem === 'missing' ? f.errors.answerMissing : problem === 'repeated' ? f.errors.answerRepeated : undefined}
                    >
                      <input
                        id={id}
                        className={inputClass}
                        value={answer}
                        onChange={(e) => setAnswer(index, e.target.value)}
                        aria-invalid={problem ? true : undefined}
                      />
                    </Field>
                  </div>
                  {answers.length > MIN_ANSWERS && (
                    <button
                      type="button"
                      className="mt-[30px] shrink-0 text-sm text-brand-red"
                      aria-label={fill(f.removeAnswer, { n: String(index + 1) })}
                      onClick={() => removeAnswer(index)}
                    >
                      {vi.questions.remove}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {errors?.correct && (
            <p role="alert" className="mt-2 text-xs text-error-ink">
              {f.errors.correct}
            </p>
          )}
          {answers.length < MAX_ANSWERS && (
            <button type="button" className="mt-3 text-brand-red" onClick={() => setAnswers((list) => [...list, ''])}>
              {f.addAnswer}
            </button>
          )}
        </fieldset>

        {formError && (
          <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
            {formError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={save.isPending}>
            {save.isPending ? vi.common.saving : f.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
