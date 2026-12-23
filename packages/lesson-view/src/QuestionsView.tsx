import { useState } from 'react';
import type { LessonQuestion } from './types.ts';
import { lessonViewText } from './vi.ts';

const LETTERS = ['A', 'B', 'C', 'D'];

/**
 * The questions of a lesson (mockup S1-quizq): one question per screen, numbered circles on top, answer cards with a
 * letter. Here the learner-facing screen is only drawn: choosing an answer highlights it (yellow with a red border) and
 * nothing is graded or stored, because grading happens on the server in the quiz epic (BR-09). The view never receives
 * a correct answer.
 */
export function QuestionsView({ questions }: { questions: LessonQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const question = questions[Math.min(index, questions.length - 1)];
  if (!question) return null;
  const total = questions.length;

  return (
    <div className="lv-quiz">
      <p className="lv-quiz-count">{lessonViewText.questionNumber.replace('{n}', String(index + 1)).replace('{total}', String(total))}</p>
      <div className="lv-quiz-dots" role="tablist" aria-label={lessonViewText.steps.questions}>
        {questions.map((q, i) => {
          const state = i === index ? 'current' : chosen[q.id] ? 'done' : 'todo';
          return (
            <button
              key={q.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={lessonViewText.questionNumber.replace('{n}', String(i + 1)).replace('{total}', String(total))}
              className={`lv-quiz-dot lv-quiz-dot-${state}`}
              onClick={() => setIndex(i)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      <h3 className="lv-quiz-text">
        {question.text}
      </h3>
      <ul className="lv-quiz-answers" role="radiogroup" aria-label={question.text}>
        {question.answers.map((answer, i) => {
          const selected = chosen[question.id] === answer.id;
          return (
            <li key={answer.id}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                className={`lv-quiz-answer${selected ? ' lv-quiz-answer-selected' : ''}`}
                onClick={() => setChosen((c) => ({ ...c, [question.id]: answer.id }))}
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
      <p className="lv-quiz-note">{lessonViewText.questionPreviewNote}</p>
    </div>
  );
}
