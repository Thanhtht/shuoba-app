import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import type { LessonQuestion } from '@shuoba/lesson-view';
import { ApiError } from './lib/api.ts';
import { makeApi, makeLessonContent, renderApp } from './test-utils.tsx';

const info = { id: 'l1', course_id: 'course-1', name: 'Xin nghỉ phép', short_description: null, status: 'draft' as const, position: 1 };
const PAGE = '/courses/course-1/lessons/l1';

const question = (id: string, position: number, text: string, answers: string[]): LessonQuestion => ({
  id, position, text, answers: answers.map((t, i) => ({ id: `${id}-a${i}`, text: t })),
});
const q1 = question('q1', 1, 'Nghe và chọn nghĩa đúng', ['Tổ trưởng ở đâu?', 'Tôi muốn xin nghỉ.', 'Ngày mai mấy giờ vào ca?', 'Máy này bị hỏng.']);
const q2 = question('q2', 2, 'Câu hai?', ['Đúng', 'Sai']);

function pageApi(overrides: Parameters<typeof makeApi>[0] = {}, questions: LessonQuestion[] = [q1, q2], status: 'draft' | 'published' = 'draft') {
  return makeApi({
    getLessonContent: vitest.fn().mockResolvedValue(makeLessonContent({ lesson: { ...info, status }, questions })),
    listQuestionKeys: vitest.fn().mockResolvedValue(Object.fromEntries(questions.map((q) => [q.id, { correctAnswerId: q.answers[1]!.id, explanation: null }]))),
    ...overrides,
  });
}

async function openTab(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('tab', { name: 'Câu hỏi' }));
}

describe('A03 lesson detail: Câu hỏi tab (E02-REQ-53..59)', () => {
  it('lists the questions in order with the correct answer shown to the teacher', async () => {
    const api = pageApi();
    renderApp(api, PAGE);
    await openTab(userEvent.setup());
    const row = (await screen.findByText('Nghe và chọn nghĩa đúng')).closest('tr')!;
    expect(await within(row).findByText('Tôi muốn xin nghỉ.')).toBeInTheDocument();
    expect(within(row).getByText('4')).toBeInTheDocument();
    expect(api.listQuestionKeys).toHaveBeenCalledWith(['q1', 'q2']);
  });

  describe('write a question (E02-REQ-53, 54)', () => {
    it('E02-REQ-53: a new question starts with 4 answer fields; saves 3 answers and one correct answer after one is removed', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      await user.type(screen.getByLabelText('Nội dung câu hỏi'), ' Câu mới? ');
      await user.type(screen.getByLabelText('Đáp án 1'), 'Một');
      await user.type(screen.getByLabelText('Đáp án 2'), 'Hai');
      expect(screen.getByLabelText('Đáp án 4')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 4' }));
      await user.type(screen.getByLabelText('Đáp án 3'), 'Ba');
      await user.click(screen.getByRole('radio', { name: 'Chọn đáp án 3 là đáp án đúng' }));
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      await waitFor(() => expect(api.saveQuestion).toHaveBeenCalledWith('l1', null, { text: 'Câu mới?', answers: ['Một', 'Hai', 'Ba'], correctIndex: 2, explanation: '' }));
      expect(await screen.findByText('Đã lưu câu hỏi.')).toBeInTheDocument();
    });

    it('E04-REQ-01: an optional explanation is sent with the question and a hint warns about letters', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      await user.type(screen.getByLabelText('Nội dung câu hỏi'), 'Câu?');
      await user.type(screen.getByLabelText('Đáp án 1'), 'Một');
      await user.type(screen.getByLabelText('Đáp án 2'), 'Hai');
      await user.type(screen.getByLabelText('Đáp án 3'), 'Ba');
      await user.type(screen.getByLabelText('Đáp án 4'), 'Bốn');
      await user.click(screen.getByRole('radio', { name: 'Chọn đáp án 1 là đáp án đúng' }));
      expect(screen.getByText(/Đừng ghi "đáp án A, B, C, D"/)).toBeInTheDocument();
      await user.type(screen.getByLabelText('Giải thích (không bắt buộc)'), ' Vì Một là đúng ');
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      await waitFor(() => expect(api.saveQuestion).toHaveBeenCalledWith('l1', null, { text: 'Câu?', answers: ['Một', 'Hai', 'Ba', 'Bốn'], correctIndex: 0, explanation: 'Vì Một là đúng' }));
    });

    it('E04-REQ-01: the editor shows the saved explanation of a question', async () => {
      const api = pageApi({ listQuestionKeys: vitest.fn().mockResolvedValue({ q1: { correctAnswerId: q1.answers[0]!.id, explanation: 'Giải thích cũ' } }) }, [q1]);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await waitFor(() => expect(api.listQuestionKeys).toHaveBeenCalled());
      await user.click(await screen.findByRole('button', { name: /Sửa/ }));
      expect(await screen.findByLabelText('Giải thích (không bắt buộc)')).toHaveValue('Giải thích cũ');
    });

    it('E02-REQ-54: equal answers are refused with a field error and nothing is sent', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      await user.type(screen.getByLabelText('Nội dung câu hỏi'), 'Câu?');
      await user.type(screen.getByLabelText('Đáp án 1'), 'Giống nhau');
      await user.type(screen.getByLabelText('Đáp án 2'), ' giống  NHAU ');
      await user.click(screen.getByRole('radio', { name: 'Chọn đáp án 1 là đáp án đúng' }));
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      expect(await screen.findByText('Đáp án này trùng với một đáp án phía trên.')).toBeInTheDocument();
      expect(api.saveQuestion).not.toHaveBeenCalled();
    });

    it('E02-REQ-54: an empty answer and a missing correct answer are refused, each next to its field', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      await user.type(screen.getByLabelText('Đáp án 1'), 'Chỉ một');
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      expect(screen.getByText('Hãy nhập nội dung câu hỏi.')).toBeInTheDocument();
      expect(screen.getAllByText('Đáp án này đang trống.')).toHaveLength(3);
      expect(screen.getByText('Hãy chọn một đáp án đúng.')).toBeInTheDocument();
      expect(api.saveQuestion).not.toHaveBeenCalled();
    });

    it('a question keeps between 2 and 4 answers', async () => {
      const user = userEvent.setup();
      renderApp(pageApi({}, []), PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      expect(screen.getAllByRole('button', { name: /Bỏ đáp án/ })).toHaveLength(4);
      expect(screen.getByLabelText('Đáp án 4')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Thêm đáp án' })).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 4' }));
      expect(screen.queryByLabelText('Đáp án 4')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Thêm đáp án' }));
      expect(screen.getByLabelText('Đáp án 4')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 4' }));
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 3' }));
      expect(screen.queryByRole('button', { name: /Bỏ đáp án/ })).not.toBeInTheDocument();
    });

    it('shows the server error when the server refuses the question', async () => {
      const api = pageApi({ saveQuestion: vitest.fn().mockRejectedValue(new ApiError('QUESTION_INVALID')) }, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await user.click((await screen.findAllByRole('button', { name: /Thêm câu hỏi|Thêm câu đầu tiên/ }))[0]!);
      await user.type(screen.getByLabelText('Nội dung câu hỏi'), 'Câu?');
      await user.type(screen.getByLabelText('Đáp án 1'), 'A');
      await user.type(screen.getByLabelText('Đáp án 2'), 'B');
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 4' }));
      await user.click(screen.getByRole('button', { name: 'Bỏ đáp án 3' }));
      await user.click(screen.getByRole('radio', { name: 'Chọn đáp án 1 là đáp án đúng' }));
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      expect(await screen.findByText(/Câu hỏi chưa hợp lệ/)).toBeInTheDocument();
    });
  });

  describe('manage questions (E02-REQ-55)', () => {
    it('edit opens with the saved answers and the saved correct answer, and saves the change', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('Câu hai?');
      await waitFor(() => expect(api.listQuestionKeys).toHaveBeenCalled());
      await screen.findAllByText('Sai');
      await user.click(screen.getByRole('button', { name: 'Sửa 2' }));
      expect(screen.getByLabelText('Nội dung câu hỏi')).toHaveValue('Câu hai?');
      expect(screen.getByRole('radio', { name: 'Chọn đáp án 2 là đáp án đúng' })).toBeChecked();
      await user.clear(screen.getByLabelText('Đáp án 1'));
      await user.type(screen.getByLabelText('Đáp án 1'), 'Chính xác');
      await user.click(screen.getByRole('button', { name: 'Lưu câu hỏi' }));
      await waitFor(() => expect(api.saveQuestion).toHaveBeenCalledWith('l1', 'q2', { text: 'Câu hai?', answers: ['Chính xác', 'Sai'], correctIndex: 1, explanation: '' }));
    });

    it('moves a question down and saves the whole order', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('Câu hai?');
      await user.click(screen.getByRole('button', { name: 'Chuyển xuống 1' }));
      await waitFor(() => expect(api.reorderQuestions).toHaveBeenCalledWith('l1', ['q2', 'q1']));
    });

    it('asks to confirm before it deletes a question', async () => {
      const api = pageApi();
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('Câu hai?');
      await user.click(screen.getByRole('button', { name: 'Xoá 2' }));
      expect(screen.getByRole('alertdialog')).toHaveTextContent('Xoá câu hỏi này?');
      expect(api.deleteQuestion).not.toHaveBeenCalled();
      await user.click(screen.getByRole('button', { name: 'Xoá câu hỏi' }));
      await waitFor(() => expect(api.deleteQuestion).toHaveBeenCalledWith('q2'));
    });
  });

  describe('reminders (E02-REQ-57, 58, 59)', () => {
    it('E02-REQ-57: the tab itself shows no extra notice (the publish dialog still does)', async () => {
      const four = [1, 2, 3, 4].map((n) => question(`q${n}`, n, `Câu số ${n}`, ['A', 'B']));
      const view = renderApp(pageApi({}, four), PAGE);
      await openTab(userEvent.setup());
      await screen.findByText('Câu số 4');
      expect(screen.queryByText('Học viên phải trả lời đúng tất cả')).not.toBeInTheDocument();
      expect(screen.queryByText(/Bài có 4 câu hỏi\./)).not.toBeInTheDocument();
      view.unmount();
    });

    it('E02-REQ-58: publishing a lesson without questions says learners only tap "Đã học xong", then publishes', async () => {
      const api = pageApi({}, []);
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await user.click(await screen.findByRole('button', { name: 'Đăng bài' }));
      const dialog = screen.getByRole('alertdialog');
      expect(dialog).toHaveTextContent('học viên chỉ bấm "Đã học xong"');
      await user.click(within(dialog).getByRole('button', { name: /^Đăng/ }));
      await waitFor(() => expect(api.setLessonStatus).toHaveBeenCalledWith('l1', 'published'));
    });

    it('E02-REQ-57: the publish dialog of a lesson with 2 questions says all must be answered correctly', async () => {
      renderApp(pageApi(), PAGE);
      await userEvent.setup().click(await screen.findByRole('button', { name: 'Đăng bài' }));
      expect(screen.getByRole('alertdialog')).toHaveTextContent('phải trả lời đúng cả 2 câu');
    });

    it('E02-REQ-59: deleting the last question of a published lesson names the consequence', async () => {
      const api = pageApi({}, [q2], 'published');
      const user = userEvent.setup();
      renderApp(api, PAGE);
      await openTab(user);
      await screen.findByText('Câu hai?');
      await user.click(screen.getByRole('button', { name: 'Xoá 1' }));
      const dialog = screen.getByRole('alertdialog');
      expect(dialog).toHaveTextContent('Xoá câu hỏi cuối cùng?');
      expect(dialog).toHaveTextContent('học viên chỉ bấm "Đã học xong"');
      await user.click(within(dialog).getByRole('button', { name: 'Xoá câu hỏi' }));
      await waitFor(() => expect(api.deleteQuestion).toHaveBeenCalledWith('q2'));
    });

    it('deleting the last question of a draft lesson uses the plain confirmation', async () => {
      const user = userEvent.setup();
      renderApp(pageApi({}, [q2], 'draft'), PAGE);
      await openTab(user);
      await screen.findByText('Câu hai?');
      await user.click(screen.getByRole('button', { name: 'Xoá 1' }));
      expect(screen.getByRole('alertdialog')).toHaveTextContent('Xoá câu hỏi này?');
    });
  });

  describe('preview (E02-REQ-22)', () => {
    it('shows the questions in the phone frame without any correct answer', async () => {
      const user = userEvent.setup();
      renderApp(pageApi(), PAGE);
      await user.click(await screen.findByRole('button', { name: 'Xem như học viên' }));
      const frame = await screen.findByTestId('phone-frame');
      await user.click(within(frame).getByRole('tab', { name: 'Kiểm tra' }));
      expect(within(frame).getByRole('heading', { name: 'Nghe và chọn nghĩa đúng' })).toBeInTheDocument();
      expect(within(frame).getAllByRole('radio')).toHaveLength(4);
      expect(within(frame).queryByText(/Đúng|Sai/)).not.toBeInTheDocument();
    });
  });
});
