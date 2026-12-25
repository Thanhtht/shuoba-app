import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonView } from './LessonView.tsx';
import type { LessonContent, LessonQuestion } from './types.ts';

const question = (id: string, text: string, answers: string[]): LessonQuestion => ({
  id, position: 1, text, answers: answers.map((t, i) => ({ id: `${id}-a${i}`, text: t })),
});

function content(questions: LessonQuestion[]): LessonContent {
  return {
    lesson: { id: 'l1', course_id: 'c1', name: 'Xin nghỉ phép', short_description: null, status: 'draft', position: 4 },
    notes: null, videos: [], vocabulary: [], questions,
  };
}

describe('questions step', () => {
  it('has no Câu hỏi chip when the lesson has no questions', () => {
    render(<LessonView content={content([])} getFileUrl={vi.fn()} />);
    expect(screen.queryByRole('tab', { name: 'Câu hỏi' })).not.toBeInTheDocument();
  });

  it('shows one question at a time with lettered answers and numbered circles', () => {
    render(
      <LessonView
        content={content([question('q1', '明天幾點上班？', ['Tổ trưởng ở đâu?', 'Tôi muốn xin nghỉ.', 'Ngày mai mấy giờ vào ca?']), question('q2', 'Câu hai?', ['Đúng', 'Sai'])])}
        getFileUrl={vi.fn()}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Kiểm tra', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Câu 1 / 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '明天幾點上班？' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: /Ngày mai mấy giờ vào ca\?/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Câu 2 / 2' }));
    expect(screen.getByRole('heading', { name: 'Câu hai?' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('highlights a chosen answer without grading it, and says it is a preview', () => {
    render(<LessonView content={content([question('q1', 'Câu một?', ['A1', 'A2'])])} getFileUrl={vi.fn()} />);
    const second = screen.getByRole('radio', { name: /A2/ });
    expect(second).toHaveAttribute('aria-checked', 'false');
    fireEvent.click(second);
    expect(second).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByText(/Đúng|Sai/)).not.toBeInTheDocument();
    expect(screen.getByText(/chưa chấm điểm/)).toBeInTheDocument();
  });
});
