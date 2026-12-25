import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { QuizView, type LessonQuizLearner } from './QuizView.tsx';
import { newSubmissionId, shuffled } from './shuffle.ts';
import type { LessonQuestion } from './types.ts';

afterEach(() => vi.restoreAllMocks());

const q = (n: number): LessonQuestion => ({
  id: `q${n}`,
  position: n,
  text: `Câu ${n}?`,
  answers: [
    { id: `q${n}a`, text: `A${n}` },
    { id: `q${n}b`, text: `B${n}` },
    { id: `q${n}c`, text: `C${n}` },
  ],
});

function quiz(attemptCount: number): LessonQuizLearner {
  return { attemptCount, bestScorePercent: attemptCount ? 60 : null, onStart: vi.fn(), onSubmit: vi.fn(), onLoadLatest: vi.fn() };
}

function show(attemptCount: number) {
  return render(
    <QuizView questions={[q(1), q(2), q(3)]} quiz={quiz(attemptCount)} completed={false} hasNextLesson={false} lessonName="Bài" onStepFinished={vi.fn()} onNextLesson={vi.fn()} onReviewLesson={vi.fn()} onClose={vi.fn()} />,
  );
}

describe('shuffle helpers (E04-REQ-10, AD-46, AD-48)', () => {
  it('keeps every item and leaves the input alone', () => {
    const input = [1, 2, 3, 4, 5];
    const out = shuffled(input, () => 0.3);
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5]);
  });
  it('makes a UUID for each submission', () => {
    const a = newSubmissionId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newSubmissionId()).not.toBe(a);
  });
});

describe('order of the quiz (E04-REQ-09, 10)', () => {
  it('first attempt: the teacher order, for questions and answers', () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    show(0);
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(screen.getByRole('heading', { name: 'Câu 1?' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['AA1', 'BB1', 'CC1']);
    expect(random).not.toHaveBeenCalled();
  });

  it('second attempt: questions and answers are shuffled', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    show(1);
    fireEvent.click(screen.getByRole('button', { name: 'Làm lại' }));
    // with a random value of 0 the shuffle of [1,2,3] gives [2,3,1]; the answers [a,b,c] give [b,c,a]
    expect(screen.getByRole('heading', { name: 'Câu 2?' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['AB2', 'BC2', 'CA2']);
  });
});
