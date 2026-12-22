import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonView } from './LessonView.tsx';
import { notesHaveContent, notesImagePaths, sanitizeNotes, type NotesDoc } from './notes.ts';
import type { LessonContent } from './types.ts';

const doc: NotesDoc = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'Từ cần nhớ' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Hãy ' }, { type: 'text', text: 'nhớ', marks: [{ type: 'bold' }] }] },
    { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'một' }] }] }] },
    { type: 'orderedList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'hai' }] }] }] },
    { type: 'image', attrs: { path: 'c/l/a.png', alt: 'ảnh' } },
  ],
};

function content(overrides: Partial<LessonContent> = {}): LessonContent {
  return {
    lesson: { id: 'l1', course_id: 'c1', name: 'Xin nghỉ phép', short_description: null, status: 'draft', position: 4 },
    notes: { content: doc, version: 1 },
    videos: [],
    vocabulary: [],
    questions: [],
    ...overrides,
  };
}

describe('LessonView', () => {
  it('E02-REQ-22: draws the lesson title, number, the notes chip and the notes', async () => {
    const getFileUrl = vi.fn().mockResolvedValue('https://files.example/a.png');
    render(<LessonView content={content()} getFileUrl={getFileUrl} lessonNumber={4} />);
    expect(screen.getByText('Bài 4')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Xin nghỉ phép' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Ghi chú', selected: true })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Từ cần nhớ', level: 3 })).toBeInTheDocument();
    expect(screen.getByText('nhớ').tagName).toBe('STRONG');
    expect(screen.getByText('một').closest('ul')).not.toBeNull();
    expect(screen.getByText('hai').closest('ol')).not.toBeNull();
    const image = await screen.findByRole('img', { name: 'ảnh' });
    expect(image).toHaveAttribute('src', 'https://files.example/a.png');
    expect(getFileUrl).toHaveBeenCalledWith('lesson-images', 'c/l/a.png');
  });

  it('hides the notes chip and says so when the lesson has no content (EXPERIENCE.md, Empty)', () => {
    render(<LessonView content={content({ notes: null })} getFileUrl={vi.fn()} />);
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.getByText('Bài này chưa có nội dung.')).toBeInTheDocument();
  });

  it('shows a message when a picture cannot be loaded', async () => {
    render(<LessonView content={content()} getFileUrl={vi.fn().mockRejectedValue(new Error('x'))} />);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không tải được ảnh.'));
  });

  it('AD-32: never inserts HTML: markup in a text node is shown as text', () => {
    const evil: NotesDoc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '<img src=x onerror=alert(1)>' }] }] };
    const { container } = render(<LessonView content={content({ notes: { content: evil, version: 1 } })} getFileUrl={vi.fn()} />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
  });
});

describe('notes document rules (AD-32)', () => {
  it('sanitizeNotes drops node types that are not allowed and keeps the six that are', () => {
    const dirty = {
      type: 'doc',
      content: [
        { type: 'blockquote', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'quote' }] }] },
        { type: 'codeBlock', content: [{ type: 'text', text: 'code' }] },
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'H1' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'italic' }, { type: 'bold' }] }] },
        { type: 'image', attrs: { src: 'https://evil.example/x.png' } },
        { type: 'image', attrs: { path: 'c/l/ok.jpg', src: 'https://signed.example/tmp' } },
      ],
    } as unknown as NotesDoc;
    expect(sanitizeNotes(dirty)).toEqual({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 3 }, content: [{ type: 'text', text: 'H1' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'bold' }] }] },
        { type: 'image', attrs: { path: 'c/l/ok.jpg' } },
      ],
    });
  });

  it('an empty or broken document becomes one empty paragraph', () => {
    expect(sanitizeNotes(null)).toEqual({ type: 'doc', content: [{ type: 'paragraph' }] });
    expect(notesHaveContent(sanitizeNotes(null))).toBe(false);
  });

  it('lists the image paths and tells content from emptiness', () => {
    expect(notesImagePaths(doc)).toEqual(['c/l/a.png']);
    expect(notesHaveContent(doc)).toBe(true);
    expect(notesHaveContent({ type: 'doc', content: [{ type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }] }] })).toBe(false);
  });
});
