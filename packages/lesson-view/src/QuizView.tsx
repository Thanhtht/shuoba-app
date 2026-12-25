import { useEffect, useMemo, useRef, useState } from 'react';
import { newSubmissionId, shuffled } from './shuffle.ts';
import type { LessonAnswer, LessonQuestion, QuizResult, QuizSubmitItem } from './types.ts';
import { lessonViewText } from './vi.ts';

const LETTERS = ['A', 'B', 'C', 'D'];
const HAN = /\p{Script=Han}/u;

export type QuizSubmitOutcome = { ok: true; result: QuizResult } | { ok: false; changed: true } | { ok: false; changed?: false; message: string };

/** What the learner app hands over for the quiz of a lesson (arch-epic E04, "Lesson view inputs"). */
export interface LessonQuizLearner {
  /** Attempts already submitted and the best score of this learner; the server's numbers (E04-REQ-30). */
  attemptCount: number;
  bestScorePercent: number | null;
  /** Analytics: the learner pressed "Bắt đầu" or "Làm lại" (E04-REQ-34). */
  onStart(): void;
  /** Sends the answers; the server grades. `changed` means the teacher changed the questions meanwhile (E04-REQ-16, 17). */
  onSubmit(submissionId: string, items: QuizSubmitItem[]): Promise<QuizSubmitOutcome>;
  /** The latest attempt, for "Xem lại bài làm gần nhất". */
  onLoadLatest(): Promise<{ ok: true; result: QuizResult } | { ok: false; message: string }>;
}

export interface QuizViewProps {
  questions: LessonQuestion[];
  quiz: LessonQuizLearner;
  /** The lesson is completed (BR-11); a pass then shows the result without the celebration (E04-REQ-25). */
  completed: boolean;
  hasNextLesson: boolean;
  /** The lesson that a pass opens, for the celebration card. */
  nextLesson?: { number: number; name: string } | undefined;
  lessonNumber?: number | undefined;
  lessonName: string;
  onStepFinished(): void;
  onNextLesson(): void;
  onReviewLesson(): void;
  onClose(): void;
}

type Phase = 'start' | 'question' | 'review' | 'result' | 'answers';

interface ShownQuestion {
  id: string;
  text: string;
  answers: LessonAnswer[];
}

/** The signature of the questions a learner answers: question ids and answer ids, in no particular order (AD-45). */
function signature(questions: LessonQuestion[]): string {
  return questions
    .map((q) => `${q.id}:${q.answers.map((a) => a.id).sort().join(',')}`)
    .sort()
    .join('|');
}

function questionText(text: string) {
  return `lv-quiz-text${HAN.test(text) ? ' lv-quiz-text-han' : ''}`;
}

/** Fixed positions so the confetti looks the same on every run and in tests. */
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  delay: ((i * 53) % 40) / 100,
  drift: ((i * 29) % 60) - 30,
  color: ['#c8161d', '#fdc830', '#2d8a3a', '#f4a09c', '#4a90d9'][i % 5]!,
}));

function Celebration({
  result,
  lessonNumber,
  nextLesson,
  onNext,
  onReview,
  onClose,
}: {
  result: QuizResult;
  lessonNumber?: number | undefined;
  nextLesson?: { number: number; name: string } | undefined;
  onNext(): void;
  onReview(): void;
  onClose(): void;
}) {
  const t = lessonViewText.quiz;
  const course = result.completed_course;
  return (
    <div className="lv-celebrate" role="dialog" aria-modal="true" aria-labelledby="lv-celebrate-title">
      <div className="lv-confetti" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            className="lv-confetti-piece"
            style={{ left: `${c.left}%`, background: c.color, animationDelay: `${c.delay}s`, ['--lv-drift' as string]: `${c.drift}px` }}
          />
        ))}
      </div>
      <div className="lv-celebrate-body">
        <div className="lv-celebrate-halo">
          <div className="lv-celebrate-circle">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
            <span>{result.score_percent}%</span>
          </div>
        </div>
        <h3 id="lv-celebrate-title" className="lv-celebrate-title">
          {course ? t.celebrateCourse : t.celebrate}
        </h3>
        <p className="lv-celebrate-sub">
          {t.celebrateSummary.replace('{c}', String(result.correct_count)).replace('{t}', String(result.total_count))}
          {lessonNumber !== undefined && ` · ${lessonViewText.lesson.replace('{n}', String(lessonNumber))}`}
        </p>
        {!course && nextLesson && (
          <div className="lv-celebrate-card">
            <span className="lv-celebrate-card-icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            <span>
              <span className="lv-celebrate-card-eyebrow">{t.nextLessonCard.replace('{n}', String(nextLesson.number))}</span>
              <span className="lv-celebrate-card-title">{nextLesson.name}</span>
            </span>
          </div>
        )}
      </div>
      <div className="lv-celebrate-actions">
        {course ? (
          <button type="button" className="lv-primary" onClick={onClose}>
            {t.toCourse}
          </button>
        ) : (
          <button type="button" className="lv-primary" onClick={onNext}>
            {t.nextLessonButton}
          </button>
        )}
        <button type="button" className="lv-link" onClick={onReview}>
          {t.reviewAnswers}
        </button>
      </div>
    </div>
  );
}

function AnswerReview({ result, onBack }: { result: QuizResult; onBack(): void }) {
  const t = lessonViewText.quiz;
  return (
    <>
      <div className="lv-quiz">
        <h3 className="lv-quiz-heading">{t.answersTitle}</h3>
        <p className="lv-quiz-sub">{t.correctOf.replace('{c}', String(result.correct_count)).replace('{t}', String(result.total_count))}</p>
        <ol className="lv-review-list">
          {result.items.map((item, index) => {
            const right = item.chosen_answer_id === item.correct_answer_id;
            return (
              <li key={item.question_id} className="lv-review-item">
                <p className="lv-review-count">
                  {t.questionNumber.replace('{n}', String(index + 1)).replace('{total}', String(result.items.length))}
                  <span className={right ? 'lv-verdict lv-verdict-right' : 'lv-verdict lv-verdict-wrong'}>{right ? `✓ ${t.right}` : `✗ ${t.wrong}`}</span>
                </p>
                <h4 className={questionText(item.text)}>{item.text}</h4>
                <ul className="lv-quiz-answers">
                  {item.answers.map((answer, i) => {
                    const isCorrect = answer.id === item.correct_answer_id;
                    const isChosen = answer.id === item.chosen_answer_id;
                    const cls = isCorrect ? ' lv-quiz-answer-correct' : isChosen ? ' lv-quiz-answer-wrong' : '';
                    return (
                      <li key={answer.id} className={`lv-quiz-answer lv-quiz-answer-static${cls}`}>
                        <span className="lv-quiz-letter" aria-hidden="true">
                          {LETTERS[i]}
                        </span>
                        <span className="lv-quiz-answer-text">{answer.text}</span>
                        {isCorrect && <span className="lv-verdict lv-verdict-right">✓ {isChosen ? t.right : t.correctAnswer}</span>}
                        {!isCorrect && isChosen && <span className="lv-verdict lv-verdict-wrong">✗ {t.wrong}</span>}
                      </li>
                    );
                  })}
                </ul>
                {item.explanation && (
                  <p className="lv-explanation">
                    <strong>{t.explanation}: </strong>
                    {item.explanation}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="lv-action">
        <button type="button" className="lv-primary" onClick={onBack}>
          {t.back}
        </button>
      </div>
    </>
  );
}

/**
 * The Kiểm tra step of a learner (E04 story 1; mockups S1-quizq, S1-quiz, S1-pass): start screen, one question per
 * screen, review list, "Nộp bài", result, celebration and the review of answers. Chosen answers live here only: they
 * are lost when the learner leaves the lesson and nothing is stored until the server grades the submission (E04-REQ-11).
 * The view never receives a correct answer before submission (BR-09) and never grades (AD-47).
 */
export function QuizView({ questions, quiz, completed, hasNextLesson, nextLesson, lessonNumber, onStepFinished, onNextLesson, onReviewLesson, onClose }: QuizViewProps) {
  const t = lessonViewText.quiz;
  const [phase, setPhase] = useState<Phase>('start');
  const [shown, setShown] = useState<ShownQuestion[]>([]);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const [skipped, setSkipped] = useState<string[]>([]);
  const [index, setIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState(false);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [celebrating, setCelebrating] = useState(false);
  const [summary, setSummary] = useState({ attempts: quiz.attemptCount, best: quiz.bestScorePercent });
  const [answersFrom, setAnswersFrom] = useState<'start' | 'result'>('start');
  const [loadingLatest, setLoadingLatest] = useState(false);
  const submissionId = useRef<string | null>(null);
  const ordered = useMemo(() => [...questions].sort((a, b) => a.position - b.position), [questions]);
  const orderedRef = useRef(ordered);
  orderedRef.current = ordered;
  const sig = signature(questions);
  const lastSig = useRef(sig);

  // The server's numbers win after a reload of the lesson (for example the learner came back).
  useEffect(() => {
    setSummary((s) => ({
      attempts: Math.max(s.attempts, quiz.attemptCount),
      best: s.best === null ? quiz.bestScorePercent : quiz.bestScorePercent === null ? s.best : Math.max(s.best, quiz.bestScorePercent),
    }));
  }, [quiz.attemptCount, quiz.bestScorePercent]);

  function begin(withNotice: boolean) {
    const list = orderedRef.current;
    // E04-REQ-09, 10: the teacher's order on the first attempt, shuffled from the second.
    const repeat = summary.attempts > 0;
    const next = (repeat ? shuffled(list) : list).map((q) => ({ id: q.id, text: q.text, answers: repeat ? shuffled(q.answers) : q.answers }));
    setShown(next);
    setChosen({});
    setSkipped([]);
    setIndex(0);
    setProblem(undefined);
    setNotice(withNotice);
    setCelebrating(false);
    submissionId.current = null;
    setPhase('question');
  }

  function start() {
    quiz.onStart();
    begin(false);
  }

  // E04-REQ-17: the teacher changed a question or an answer while the learner was answering: start again with the new ones.
  useEffect(() => {
    if (lastSig.current === sig) return;
    lastSig.current = sig;
    if (phase === 'question' || phase === 'review') begin(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);

  const total = shown.length;
  const current = shown[index];
  const answeredCount = shown.filter((q) => chosen[q.id]).length;

  function nextUnanswered(from: number, includeSelf: boolean): number | undefined {
    for (let k = 1; k <= total; k += 1) {
      if (k === total && !includeSelf) break;
      const i = (from + k) % total;
      if (!chosen[shown[i]!.id]) return i;
    }
    return undefined;
  }

  function choose(questionId: string, answerId: string) {
    submissionId.current = null; // AD-46: new answers, new submission id
    setChosen((c) => ({ ...c, [questionId]: answerId }));
    setSkipped((list) => list.filter((id) => id !== questionId));
  }

  function goNext() {
    const next = nextUnanswered(index, true);
    if (next === undefined) {
      setPhase('review');
    } else {
      setIndex(next);
    }
  }

  function answerLater() {
    if (!current) return;
    const next = nextUnanswered(index, false);
    if (next === undefined) return;
    setSkipped((list) => (list.includes(current.id) ? list : [...list, current.id]));
    setIndex(next);
  }

  async function submit() {
    if (submitting || answeredCount !== total) return;
    setSubmitting(true);
    setProblem(undefined);
    submissionId.current ??= newSubmissionId();
    const items: QuizSubmitItem[] = shown.map((q) => ({ question_id: q.id, answer_ids: q.answers.map((a) => a.id), chosen_answer_id: chosen[q.id]! }));
    const outcome = await quiz.onSubmit(submissionId.current, items);
    setSubmitting(false);
    if (outcome.ok) {
      setResult(outcome.result);
      setSummary({ attempts: outcome.result.attempt_count, best: outcome.result.best_score_percent });
      onStepFinished();
      setCelebrating(outcome.result.passed && outcome.result.completed_lesson);
      setPhase('result');
    } else if (outcome.changed) {
      setNotice(true); // the lesson is reloaded; the effect above restarts the quiz with the new questions
    } else {
      setProblem(outcome.message);
    }
  }

  async function openLatest() {
    setLoadingLatest(true);
    setProblem(undefined);
    const loaded = await quiz.onLoadLatest();
    setLoadingLatest(false);
    if (loaded.ok) {
      setResult(loaded.result);
      setAnswersFrom('start');
      setPhase('answers');
    } else {
      setProblem(loaded.message);
    }
  }

  if (questions.length === 0) return null;

  if (phase === 'answers' && result) {
    return <AnswerReview result={result} onBack={() => setPhase(answersFrom)} />;
  }

  if (phase === 'start') {
    return (
      <>
        <div className="lv-quiz lv-quiz-start">
          <h3 className="lv-quiz-heading">{t.title}</h3>
          {summary.attempts === 0 ? (
            <p className="lv-quiz-sub">{t.intro.replace('{n}', String(questions.length))}</p>
          ) : (
            <div className="lv-best">
              <p className="lv-best-label">{t.bestScore}</p>
              <p className="lv-best-score">{summary.best ?? 0}%</p>
              <p className="lv-quiz-sub">{t.attempts.replace('{n}', String(summary.attempts))}</p>
            </div>
          )}
        </div>
        <div className="lv-action">
          {problem && (
            <p role="alert" className="lv-action-error">
              {problem}
            </p>
          )}
          <button type="button" className="lv-primary" onClick={start}>
            {summary.attempts === 0 ? t.start : t.retake}
          </button>
          {summary.attempts > 0 && (
            <button type="button" className="lv-secondary" disabled={loadingLatest} onClick={() => void openLatest()}>
              {loadingLatest ? t.loadingLatest : t.reviewLatest}
            </button>
          )}
          {summary.attempts > 0 && completed && hasNextLesson && (
            <button type="button" className="lv-secondary" onClick={onNextLesson}>
              {lessonViewText.nextLesson}
            </button>
          )}
        </div>
      </>
    );
  }

  if (phase === 'result' && result) {
    const lines = result.passed ? t.passedScore : t.failedScore;
    return (
      <>
        <div className="lv-quiz lv-quiz-start">
          <div className={`lv-result-circle${result.passed ? ' lv-result-circle-pass' : ''}`}>{result.score_percent}%</div>
          <p className="lv-quiz-sub lv-result-text">{lines.replace('{score}', String(result.score_percent))}</p>
          <p className="lv-quiz-sub">{t.correctOf.replace('{c}', String(result.correct_count)).replace('{t}', String(result.total_count))}</p>
        </div>
        <div className="lv-action">
          {result.passed && hasNextLesson && !result.completed_course && (
            <button type="button" className="lv-primary" onClick={onNextLesson}>
              {lessonViewText.nextLesson}
            </button>
          )}
          {!result.passed && (
            <button type="button" className="lv-primary" onClick={start}>
              {t.retake}
            </button>
          )}
          {result.passed && (
            <button type="button" className="lv-secondary" onClick={start}>
              {t.retake}
            </button>
          )}
          <button
            type="button"
            className="lv-secondary"
            onClick={() => {
              setAnswersFrom('result');
              setPhase('answers');
            }}
          >
            {t.reviewAnswers}
          </button>
          {!result.passed && (
            <button type="button" className="lv-secondary" onClick={onReviewLesson}>
              {t.reviewLesson}
            </button>
          )}
        </div>
        {celebrating && (
          <Celebration
            result={result}
            lessonNumber={lessonNumber}
            nextLesson={nextLesson}
            onNext={onNextLesson}
            onClose={onClose}
            onReview={() => {
              setCelebrating(false);
              setAnswersFrom('result');
              setPhase('answers');
            }}
          />
        )}
      </>
    );
  }

  if (phase === 'review') {
    return (
      <>
        <div className="lv-quiz">
          <h3 className="lv-quiz-heading">{t.reviewTitle}</h3>
          <p className="lv-quiz-sub">{t.reviewHint}</p>
          <ol className="lv-review-list">
            {shown.map((q, i) => {
              const answer = q.answers.find((a) => a.id === chosen[q.id]);
              const letter = LETTERS[q.answers.findIndex((a) => a.id === chosen[q.id])];
              return (
                <li key={q.id}>
                  <button
                    type="button"
                    className="lv-review-row"
                    onClick={() => {
                      setIndex(i);
                      setPhase('question');
                    }}
                  >
                    <span className="lv-review-num">{i + 1}</span>
                    <span className="lv-review-main">
                      <span className="lv-review-q">{q.text}</span>
                      <span className="lv-review-a">
                        {letter}. {answer?.text}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="lv-action">
          {problem && (
            <p role="alert" className="lv-action-error">
              {problem}
            </p>
          )}
          <button type="button" className="lv-primary" disabled={submitting || answeredCount !== total} onClick={() => void submit()}>
            {submitting ? t.submitting : t.submit}
          </button>
        </div>
      </>
    );
  }

  // phase === 'question'
  if (!current) return null;
  const laterCount = skipped.filter((id) => !chosen[id]).length;
  const canSkip = nextUnanswered(index, false) !== undefined && !chosen[current.id];
  return (
    <>
      <div className="lv-quiz">
        {notice && (
          <p role="status" className="lv-quiz-notice">
            <strong>{t.changed}</strong> {t.changedBody}
          </p>
        )}
        <div className="lv-quiz-head">
          <p className="lv-quiz-count">{t.questionNumber.replace('{n}', String(index + 1)).replace('{total}', String(total))}</p>
          {laterCount > 0 && <span className="lv-quiz-later">{t.laterCount.replace('{n}', String(laterCount))}</span>}
        </div>
        <div className="lv-quiz-dots" role="list">
          {shown.map((q, i) => {
            const state = i === index ? 'current' : chosen[q.id] ? 'done' : skipped.includes(q.id) ? 'skipped' : 'todo';
            return (
              <button
                key={q.id}
                type="button"
                role="listitem"
                aria-label={t.questionNumber.replace('{n}', String(i + 1)).replace('{total}', String(total))}
                aria-current={i === index ? 'step' : undefined}
                className={`lv-quiz-dot lv-quiz-dot-${state}`}
                onClick={() => setIndex(i)}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <h3 className={questionText(current.text)}>{current.text}</h3>
        <ul className="lv-quiz-answers" role="radiogroup" aria-label={current.text}>
          {current.answers.map((answer, i) => {
            const selected = chosen[current.id] === answer.id;
            return (
              <li key={answer.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`lv-quiz-answer${selected ? ' lv-quiz-answer-selected' : ''}`}
                  onClick={() => choose(current.id, answer.id)}
                >
                  <span className="lv-quiz-letter" aria-hidden="true">
                    {LETTERS[i]}
                  </span>
                  <span className="lv-quiz-answer-text">{answer.text}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="lv-action lv-action-row">
        <button type="button" className="lv-light" disabled={!canSkip} onClick={answerLater}>
          {t.answerLater}
        </button>
        <button type="button" className="lv-primary" disabled={!chosen[current.id]} onClick={goNext}>
          {t.nextQuestion}
        </button>
      </div>
    </>
  );
}
