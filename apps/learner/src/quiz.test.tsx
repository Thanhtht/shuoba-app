import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi as vitest } from 'vitest';
import type { LessonQuestion, QuizResult, QuizSubmitItem } from '@shuoba/lesson-view';
import { setTrackSink } from '@shuoba/shared';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, makeContent, makeLesson, renderApp } from './test-utils.tsx';

const signedIn = () => vitest.fn().mockResolvedValue(lan);
afterEach(() => setTrackSink(null));

const question = (n: number, text: string): LessonQuestion => ({
  id: `q${n}`,
  position: n,
  text,
  answers: [
    { id: `q${n}-right`, text: `Đúng ${n}` },
    { id: `q${n}-wrong`, text: `Sai ${n}` },
  ],
});
const questions = [question(1, 'Câu một?'), question(2, 'Câu hai?'), question(3, 'Câu ba?')];

/** The server's grading, as the fake database does it: an answer id ending in "right" is correct. */
function grade(items: QuizSubmitItem[], extra: Partial<QuizResult> = {}): QuizResult {
  const correct = items.filter((i) => i.chosen_answer_id.endsWith('right')).length;
  return {
    attempt_id: 'att-1',
    submitted_at: '2026-12-25T00:00:00Z',
    correct_count: correct,
    total_count: items.length,
    score_percent: Math.floor((correct * 100) / items.length),
    passed: correct * 100 >= items.length * 80,
    completed_lesson: correct * 100 >= items.length * 80,
    completed_course: false,
    best_score_percent: Math.floor((correct * 100) / items.length),
    attempt_count: 1,
    items: items.map((i) => {
      const q = questions.find((x) => x.id === i.question_id)!;
      return {
        question_id: q.id,
        text: q.text,
        answers: i.answer_ids.map((id) => q.answers.find((a) => a.id === id)!),
        chosen_answer_id: i.chosen_answer_id,
        correct_answer_id: `${q.id}-right`,
        explanation: q.id === 'q1' ? 'Vì sao: giải thích một' : null,
      };
    }),
    ...extra,
  };
}

function setup(overrides: Parameters<typeof makeApi>[0] = {}, content = makeContent('lesson-3', { notes: null, questions, quiz: { attempt_count: 0, best_score_percent: null } })) {
  const api = makeApi({
    restoreSession: signedIn(),
    getLessonContent: vitest.fn().mockResolvedValue(content),
    submitQuiz: vitest.fn().mockImplementation(async (_l: string, _s: string, items: QuizSubmitItem[]) => grade(items)),
    ...overrides,
  });
  renderApp(api, '/lesson/lesson-3');
  return { api, user: userEvent.setup() };
}

async function answerAll(user: ReturnType<typeof userEvent.setup>, rights: boolean[]) {
  for (let i = 0; i < rights.length; i += 1) {
    const radios = await screen.findAllByRole('radio');
    await user.click(radios.find((r) => (r.textContent ?? '').includes(rights[i] ? 'Đúng' : 'Sai'))!);
    await user.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
  }
}

describe('lesson quiz of a learner (E04 story 1)', () => {
  it('E04-REQ-04, 05, 09: starts at any time, one question per screen, teacher order on the first attempt', async () => {
    const { user } = setup();
    expect(await screen.findByRole('heading', { name: 'Bài kiểm tra' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Bắt đầu' }));
    expect(screen.getByText('Câu 1/3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Câu một?' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((r) => r.textContent)).toEqual(['AĐúng 1', 'BSai 1']);
    expect(screen.getByRole('button', { name: 'Câu tiếp theo' })).toBeDisabled();
  });

  it('E04-REQ-06, 07, 08: "Trả lời sau" comes back to the skipped question; no "Nộp bài" before every question has an answer', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await user.click(screen.getByRole('button', { name: 'Trả lời sau' }));
    expect(screen.getByText('Câu 2/3')).toBeInTheDocument();
    expect(screen.getByText('1 câu để sau')).toBeInTheDocument();
    await user.click(screen.getAllByRole('radio')[0]!);
    await user.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
    await user.click(screen.getAllByRole('radio')[0]!);
    await user.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
    // after the last question the skipped one comes back
    expect(screen.getByText('Câu 1/3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Nộp bài' })).not.toBeInTheDocument();
    await user.click(screen.getAllByRole('radio')[0]!);
    await user.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
    expect(await screen.findByRole('button', { name: 'Nộp bài' })).toBeEnabled();
    // a question can be changed from the review list
    await user.click(screen.getByRole('button', { name: /Câu hai\?/ }));
    expect(screen.getByText('Câu 2/3')).toBeInTheDocument();
  });

  it('E04-REQ-12, 20, 23: a pass shows the celebration, opens the next lesson and sends two events with ids only', async () => {
    const events: [string, unknown][] = [];
    setTrackSink((name, props) => events.push([name, props]));
    let submitted = false;
    const getCourseLessons = vitest.fn().mockImplementation(async () =>
      submitted
        ? [makeLesson(2, { state: 'done' }), makeLesson(3, { state: 'done', best_score_percent: 100 }), makeLesson(4, { state: 'open', is_next: true, name: 'Tăng ca và đổi ca' })]
        : [makeLesson(2, { state: 'done' }), makeLesson(3, { state: 'open', is_next: true }), makeLesson(4, { name: 'Tăng ca và đổi ca' })],
    );
    const { user, api } = setup({
      getCourseLessons,
      submitQuiz: vitest.fn().mockImplementation(async (_l: string, _s: string, items: QuizSubmitItem[]) => {
        submitted = true;
        return grade(items);
      }),
    });
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await answerAll(user, [true, true, true]);
    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Chúc mừng bạn đã vượt qua bài kiểm tra! Bài học tiếp theo đã sẵn sàng')).toBeInTheDocument();
    expect(within(dialog).getByText('100%')).toBeInTheDocument();
    expect(within(dialog).getByText('Tăng ca và đổi ca')).toBeInTheDocument();
    expect(api.submitQuiz).toHaveBeenCalledTimes(1);
    expect(events.filter(([n]) => n.startsWith('quiz_') || n === 'lesson_completed')).toEqual([
      ['quiz_started', { account_id: lan.id, lesson_id: 'lesson-3' }],
      ['quiz_submitted', { account_id: lan.id, lesson_id: 'lesson-3', passed: true }],
      ['lesson_completed', { account_id: lan.id, lesson_id: 'lesson-3' }],
    ]);
    await user.click(within(dialog).getByRole('button', { name: 'Học bài tiếp theo' }));
    await waitFor(() => expect(api.getLessonContent).toHaveBeenCalledWith('lesson-4'));
  });

  it('E04-REQ-24: passing the last lesson says the course is finished and offers no next lesson', async () => {
    const { user } = setup({
      submitQuiz: vitest.fn().mockImplementation(async (_l: string, _s: string, items: QuizSubmitItem[]) => grade(items, { completed_course: true })),
    });
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await answerAll(user, [true, true, true]);
    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Chúc mừng bạn đã hoàn thành khoá học!')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Học bài tiếp theo' })).not.toBeInTheDocument();
  });

  it('E04-REQ-26, 27: below 80% shows the limit, the answers with explanations, "Làm lại" and "Xem lại bài học"', async () => {
    const { user } = setup();
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await answerAll(user, [false, true, false]);
    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    expect(await screen.findByText('Bạn đạt 33%. Cần 80% để qua bài. Xem lại video và từ vựng rồi làm lại nhé.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Làm lại' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xem lại bài học' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem lại bài làm' }));
    expect(screen.getByText('Vì sao: giải thích một')).toBeInTheDocument();
    expect(screen.getAllByText(/✗ Sai/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/✓ /).length).toBeGreaterThan(0);
  });

  it('E04-REQ-14, 15: no connection keeps the answers; the second tap sends the same submission id', async () => {
    const submitQuiz = vitest
      .fn()
      .mockRejectedValueOnce(new ApiError('NETWORK'))
      .mockImplementation(async (_l: string, _s: string, items: QuizSubmitItem[]) => grade(items));
    const { user } = setup({ submitQuiz });
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await answerAll(user, [true, true, false]);
    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối mạng');
    await user.click(screen.getByRole('button', { name: 'Nộp bài' }));
    expect(await screen.findByText(/Bạn đạt 66%/)).toBeInTheDocument();
    expect(submitQuiz).toHaveBeenCalledTimes(2);
    expect(submitQuiz.mock.calls[0]![1]).toBe(submitQuiz.mock.calls[1]![1]);
    expect(submitQuiz.mock.calls[1]![2]).toEqual(submitQuiz.mock.calls[0]![2]);
  });

  it('E04-REQ-16, 17: changed questions restart the quiz with the new ones and a message', async () => {
    const changed = [question(1, 'Câu một (mới)?'), question(2, 'Câu hai?')];
    const getLessonContent = vitest
      .fn()
      .mockResolvedValueOnce(makeContent('lesson-3', { notes: null, questions, quiz: { attempt_count: 0, best_score_percent: null } }))
      .mockResolvedValue(makeContent('lesson-3', { notes: null, questions: changed, quiz: { attempt_count: 0, best_score_percent: null } }));
    const submitQuiz = vitest.fn().mockRejectedValue(new ApiError('QUESTIONS_CHANGED'));
    const { user } = setup({ getLessonContent, submitQuiz });
    await user.click(await screen.findByRole('button', { name: 'Bắt đầu' }));
    await answerAll(user, [true, true, true]);
    await user.click(await screen.findByRole('button', { name: 'Nộp bài' }));
    expect(await screen.findByText('Câu hỏi vừa được cập nhật')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Câu một (mới)?' })).toBeInTheDocument();
    expect(screen.getByText('Câu 1/2')).toBeInTheDocument();
  });

  it('E04-REQ-10, 28, 30: a lesson tried before shows best score, the latest attempt and "Làm lại"', async () => {
    const latest = grade(
      [{ question_id: 'q1', answer_ids: ['q1-wrong', 'q1-right'], chosen_answer_id: 'q1-right' }, { question_id: 'q2', answer_ids: ['q2-right', 'q2-wrong'], chosen_answer_id: 'q2-wrong' }, { question_id: 'q3', answer_ids: ['q3-right', 'q3-wrong'], chosen_answer_id: 'q3-right' }],
      { attempt_count: 2, best_score_percent: 90 },
    );
    const { user, api } = setup(
      { getLatestQuizAttempt: vitest.fn().mockResolvedValue(latest) },
      makeContent('lesson-3', { notes: null, questions, quiz: { attempt_count: 2, best_score_percent: 90 } }),
    );
    expect(await screen.findByText('90%')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Xem lại bài làm gần nhất' }));
    expect(api.getLatestQuizAttempt).toHaveBeenCalledWith('lesson-3');
    expect(await screen.findByText('Bài làm của bạn')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Quay lại' }));
    await user.click(screen.getByRole('button', { name: 'Làm lại' }));
    expect(screen.getByText('Câu 1/3')).toBeInTheDocument();
  });

  it('E04-REQ-31: the course path shows the best score of an attempted lesson', async () => {
    const getCourseLessons = vitest.fn().mockResolvedValue([makeLesson(1, { state: 'done', best_score_percent: 86 }), makeLesson(2, { state: 'open', is_next: true })]);
    renderApp(makeApi({ restoreSession: signedIn(), getCourseLessons }), '/');
    expect(await screen.findByText('Cao nhất 86%')).toBeInTheDocument();
  });
});
