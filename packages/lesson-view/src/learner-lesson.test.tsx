import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonView, type LessonLearner } from './LessonView.tsx';
import type { PlayerFullscreen } from './fullscreen.ts';
import type { LessonContent } from './types.ts';

export function fakeFullscreen(overrides: Partial<PlayerFullscreen> = {}): PlayerFullscreen {
  return { canElementFullscreen: () => true, enter: vi.fn().mockResolvedValue(undefined), exit: vi.fn().mockResolvedValue(undefined), isActive: () => false, onChange: () => () => undefined, ...overrides };
}

const notes = { type: 'doc' as const, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ghi chú của bài' }] }] };

function content(overrides: Partial<LessonContent> = {}): LessonContent {
  return {
    lesson: { id: 'l1', course_id: 'c1', name: 'Xin nghỉ phép', short_description: null, status: 'published', position: 4 },
    notes: { content: notes, version: 1 },
    videos: [{ id: 'v1', kind: 'lecture', title: 'Bài giảng', position: 1, file_path: 'c/l/v.mp4', size_bytes: 10, duration_seconds: 60 }],
    vocabulary: [{ id: 'w1', position: 1, hanzi: '請假', pinyin: 'qǐngjià', meaning: 'xin nghỉ', audio_status: 'pending', audio_source: null, audio_path: null }],
    questions: [],
    ...overrides,
  };
}

function learner(overrides: Partial<LessonLearner> = {}): LessonLearner {
  return {
    completed: false,
    hasNextLesson: false,
    finishedSteps: [],
    onStepFinished: vi.fn(),
    onMarkDone: vi.fn().mockResolvedValue({ ok: true }),
    onNextLesson: vi.fn(),
    onClose: vi.fn(),
    username: 'an.nguyen',
    getPosition: vi.fn().mockReturnValue(0),
    savePosition: vi.fn(),
    fullscreen: fakeFullscreen(),
    onVideoEvent: vi.fn(),
    ...overrides,
  };
}

const getFileUrl = vi.fn().mockResolvedValue('https://files.test/x');

describe('LessonView as the learner sees it', () => {
  it('E03-REQ-24: shows Video, Từ vựng, Ghi chú in this order and hides empty steps', () => {
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={learner()} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Video', 'Từ vựng', 'Ghi chú']);
  });

  it('E03-REQ-24: a lesson with notes only has one step', () => {
    render(<LessonView content={content({ videos: [], vocabulary: [] })} getFileUrl={getFileUrl} learner={learner()} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Ghi chú']);
  });

  it('E03-REQ-24: the Kiểm tra step comes last', () => {
    const questions = [{ id: 'q1', position: 1, text: 'Câu?', answers: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }];
    render(<LessonView content={content({ questions })} getFileUrl={getFileUrl} learner={learner()} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Video', 'Từ vựng', 'Ghi chú', 'Kiểm tra']);
  });

  it('E03-REQ-25: any step opens at any time', () => {
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={learner()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Ghi chú' }));
    expect(screen.getByText('Ghi chú của bài')).toBeInTheDocument();
  });

  it('E03-REQ-26: Tiếp tục opens the next step and ticks the left one', () => {
    const l = learner();
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={l} />);
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));
    expect(l.onStepFinished).toHaveBeenCalledWith('video');
    expect(screen.getByRole('tab', { name: 'Từ vựng', selected: true })).toBeInTheDocument();
  });

  it('shows a tick on a finished chip', () => {
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={learner({ finishedSteps: ['vocabulary'] })} />);
    expect(screen.getByRole('tab', { name: /Từ vựng/ })).toHaveClass('lv-chip-done');
  });

  it('E03-REQ-18: only the last step has "Đã học xong"', () => {
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={learner()} />);
    expect(screen.queryByRole('button', { name: 'Đã học xong' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Ghi chú' }));
    expect(screen.getByRole('button', { name: 'Đã học xong' })).toBeInTheDocument();
  });

  it('E03-REQ-19: asks once, then marks the lesson as done', async () => {
    const l = learner();
    render(<LessonView content={content({ videos: [], vocabulary: [] })} getFileUrl={getFileUrl} learner={l} />);
    fireEvent.click(screen.getByRole('button', { name: 'Đã học xong' }));
    expect(l.onMarkDone).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Đã học xong' })[1]!);
    await waitFor(() => expect(l.onMarkDone).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('E03-REQ-23: a failed save shows the message and keeps the button', async () => {
    const l = learner({ onMarkDone: vi.fn().mockResolvedValue({ ok: false, message: 'Mất kết nối mạng.' }) });
    render(<LessonView content={content({ videos: [], vocabulary: [] })} getFileUrl={getFileUrl} learner={l} />);
    fireEvent.click(screen.getByRole('button', { name: 'Đã học xong' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Đã học xong' })[1]!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối mạng.');
    expect(screen.getAllByRole('button', { name: 'Đã học xong' }).length).toBeGreaterThan(0);
  });

  it('E03-REQ-21: a completed lesson with a following open lesson offers "Bài tiếp theo"', () => {
    const l = learner({ completed: true, hasNextLesson: true });
    render(<LessonView content={content({ videos: [], vocabulary: [] })} getFileUrl={getFileUrl} learner={l} />);
    expect(screen.queryByRole('button', { name: 'Đã học xong' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Bài tiếp theo' }));
    expect(l.onNextLesson).toHaveBeenCalled();
  });

  it('E04: the Kiểm tra step starts the quiz and the lesson has no done button (replaces E03-REQ-27)', () => {
    const questions = [{ id: 'q1', position: 1, text: 'Câu?', answers: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }];
    const quiz = { attemptCount: 0, bestScorePercent: null, onStart: vi.fn(), onSubmit: vi.fn(), onLoadLatest: vi.fn() };
    render(<LessonView content={content({ videos: [], vocabulary: [], notes: null, questions })} getFileUrl={getFileUrl} learner={learner({ quiz })} />);
    expect(screen.getByRole('button', { name: 'Bắt đầu' })).toBeInTheDocument();
    expect(screen.queryByText('Phần kiểm tra sẽ có trong bản sau')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đã học xong' })).not.toBeInTheDocument();
  });

  it('the close button leaves the lesson', () => {
    const l = learner();
    render(<LessonView content={content()} getFileUrl={getFileUrl} learner={l} />);
    fireEvent.click(screen.getByRole('button', { name: 'Đóng bài học' }));
    expect(l.onClose).toHaveBeenCalled();
  });

  it('AD-40: the teacher preview has no done button, tick, close button or progress bar', () => {
    render(<LessonView content={content({ videos: [], vocabulary: [] })} getFileUrl={getFileUrl} />);
    expect(screen.queryByRole('button', { name: 'Đã học xong' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đóng bài học' })).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });
});
