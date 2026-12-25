import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonView } from './LessonView.tsx';
import { notesHaveContent, notesImagePaths, sanitizeNotes, type NotesDoc } from './notes.ts';
import type { LessonContent, LessonVideo } from './types.ts';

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

const video = (overrides: Partial<LessonVideo>): LessonVideo => ({
  id: 'v1',
  kind: 'lecture',
  title: 'Chào và xin phép',
  position: 1,
  file_path: 'a/b/c/v1.mp4',
  size_bytes: 1000,
  duration_seconds: 365,
  ...overrides,
});

describe('LessonView videos', () => {
  const videos = [
    video({}),
    video({ id: 'v2', title: 'Nói lý do', position: 2, file_path: 'a/b/c/v2.mp4', duration_seconds: 240 }),
    video({ id: 'v3', kind: 'situation', title: 'Gặp tổ trưởng', position: 3, file_path: 'a/b/c/v3.mp4', duration_seconds: null }),
  ];

  it('E02-REQ-23: one Video chip, parts listed in teacher order with their type and length', async () => {
    const getFileUrl = vi.fn().mockResolvedValue('https://files.example/v1.mp4');
    render(<LessonView content={content({ videos })} getFileUrl={getFileUrl} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Video', 'Ghi chú']);
    expect(screen.getByRole('tab', { name: 'Video', selected: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Phần 1 · Chào và xin phép/ })).toHaveTextContent('6:05');
    expect(screen.getByRole('button', { name: /Phần 2 · Nói lý do/ })).toHaveTextContent('4:00');
    expect(screen.getByRole('button', { name: /Phần 3 · Gặp tổ trưởng/ })).toHaveTextContent('Tình huống');
    expect(screen.getByRole('button', { name: /Phần 1 · Chào và xin phép/ })).toHaveTextContent('Bài giảng');
    await waitFor(() => expect(getFileUrl).toHaveBeenCalledWith('lesson-videos', 'a/b/c/v1.mp4'));
    const player = await screen.findByLabelText('Chào và xin phép');
    expect(player).toHaveAttribute('src', 'https://files.example/v1.mp4');
    expect(player).not.toHaveAttribute('controls');
    expect(player).toHaveAttribute('controlslist', expect.stringContaining('nodownload'));
  });

  it('plays the part the learner taps', async () => {
    const getFileUrl = vi.fn(async (_bucket: string, path: string) => `https://files.example/${path}`);
    render(<LessonView content={content({ videos })} getFileUrl={getFileUrl} />);
    fireEvent.click(screen.getByRole('button', { name: /Phần 2 · Nói lý do/ }));
    expect(await screen.findByLabelText('Nói lý do')).toHaveAttribute('src', 'https://files.example/a/b/c/v2.mp4');
    expect(screen.getByRole('button', { name: /Phần 2/ })).toHaveAttribute('aria-current', 'true');
  });

  it('BR-07: asks for a new link when the video fails; shows the message when that fails too, and "Thử lại" asks again', async () => {
    const getFileUrl = vi.fn().mockResolvedValueOnce('https://files.example/old').mockResolvedValueOnce('https://files.example/old2').mockResolvedValue('https://files.example/new');
    render(<LessonView content={content({ videos: [video({})] })} getFileUrl={getFileUrl} />);
    fireEvent.error(await screen.findByLabelText('Chào và xin phép'));
    await waitFor(() => expect(getFileUrl).toHaveBeenCalledTimes(2));
    fireEvent.error(await screen.findByLabelText('Chào và xin phép'));
    expect(await screen.findByText('Không phát được video.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByLabelText('Chào và xin phép')).toHaveAttribute('src', 'https://files.example/new');
    expect(getFileUrl).toHaveBeenCalledTimes(3);
  });

  it('keeps working when the browser reports the length and the position of the video', async () => {
    render(<LessonView content={content({ videos: [video({ duration_seconds: null })] })} getFileUrl={vi.fn().mockResolvedValue('https://files.example/v1.mp4')} />);
    const player = await screen.findByLabelText('Chào và xin phép');
    Object.defineProperty(player, 'duration', { value: 125, configurable: true });
    fireEvent.loadedMetadata(player);
    Object.defineProperty(player, 'currentTime', { value: 61, configurable: true });
    fireEvent.timeUpdate(player);
    expect(await screen.findByText('1:01 / 2:05')).toBeInTheDocument();
  });

  it('shows the failure when no link can be made', async () => {
    render(<LessonView content={content({ videos: [video({})] })} getFileUrl={vi.fn().mockRejectedValue(new Error('x'))} />);
    expect(await screen.findByText('Không phát được video.')).toBeInTheDocument();
  });
});
