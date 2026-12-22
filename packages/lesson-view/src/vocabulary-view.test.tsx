import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LessonView } from './LessonView.tsx';
import type { LessonContent, LessonWord } from './types.ts';

const word = (id: string, hanzi: string, extra: Partial<LessonWord> = {}): LessonWord => ({
  id, position: 1, hanzi, pinyin: 'qǐngjià', meaning: 'xin nghỉ phép', audio_status: 'ready', audio_source: 'generated', audio_path: `c/l/${id}/a.mp3`, ...extra,
});

function content(words: LessonWord[]): LessonContent {
  return {
    lesson: { id: 'l1', course_id: 'c1', name: 'Xin nghỉ phép', short_description: null, status: 'draft', position: 4 },
    notes: null, videos: [], vocabulary: words, questions: [],
  };
}

interface FakeAudio { src: string; play: ReturnType<typeof vi.fn>; pause: ReturnType<typeof vi.fn>; onended: (() => void) | null; onerror: (() => void) | null }
let created: FakeAudio[] = [];

beforeEach(() => {
  created = [];
  vi.stubGlobal('Audio', function (this: FakeAudio, src: string) {
    this.src = src;
    this.play = vi.fn().mockResolvedValue(undefined);
    this.pause = vi.fn();
    this.onended = null;
    this.onerror = null;
    created.push(this);
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('vocabulary step', () => {
  it('shows a Từ vựng chip, the count, and one card per word with pinyin and meaning', () => {
    render(<LessonView content={content([word('w1', '请假'), word('w2', '生病', { pinyin: 'shēngbìng', meaning: 'bị ốm' })])} getFileUrl={vi.fn()} />);
    expect(screen.getByRole('tab', { name: 'Từ vựng', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Chạm vào loa để nghe. 2 từ trong bài.')).toBeInTheDocument();
    expect(screen.getByText('请假')).toBeInTheDocument();
    expect(screen.getByText('shēngbìng')).toBeInTheDocument();
    expect(screen.getByText('bị ốm')).toBeInTheDocument();
  });

  it('plays only when tapped, asks for a link in the audio bucket, and marks the playing card', async () => {
    const getFileUrl = vi.fn().mockResolvedValue('https://files.example/a.mp3');
    render(<LessonView content={content([word('w1', '请假')])} getFileUrl={getFileUrl} />);
    expect(created).toHaveLength(0); // no autoplay
    fireEvent.click(screen.getByRole('button', { name: 'Nghe 请假' }));
    await waitFor(() => expect(created).toHaveLength(1));
    expect(getFileUrl).toHaveBeenCalledWith('lesson-audio', 'c/l/w1/a.mp3');
    expect(created[0]?.src).toBe('https://files.example/a.mp3');
    expect(created[0]?.play).toHaveBeenCalled();
    expect(document.querySelector('[data-playing="true"]')).not.toBeNull();
    created[0]?.onended?.();
    await waitFor(() => expect(document.querySelector('[data-playing="true"]')).toBeNull());
  });

  it('tapping the card plays too, and tapping again replays from the start', async () => {
    render(<LessonView content={content([word('w1', '请假')])} getFileUrl={vi.fn().mockResolvedValue('u')} />);
    fireEvent.click(screen.getByText('请假'));
    await waitFor(() => expect(created).toHaveLength(1));
    fireEvent.click(screen.getByText('请假'));
    await waitFor(() => expect(created).toHaveLength(2));
    expect(created[0]?.pause).toHaveBeenCalled();
  });

  it('only one word plays at a time', async () => {
    render(<LessonView content={content([word('w1', '请假'), word('w2', '生病')])} getFileUrl={vi.fn().mockResolvedValue('u')} />);
    fireEvent.click(screen.getByRole('button', { name: 'Nghe 请假' }));
    await waitFor(() => expect(created).toHaveLength(1));
    fireEvent.click(screen.getByRole('button', { name: 'Nghe 生病' }));
    await waitFor(() => expect(created).toHaveLength(2));
    expect(created[0]?.pause).toHaveBeenCalled();
    expect(document.querySelectorAll('[data-playing="true"]')).toHaveLength(1);
  });

  it('AD-8: a word whose audio is pending shows "Đang tạo âm thanh" and its button is disabled', () => {
    render(<LessonView content={content([word('w1', '请假', { audio_status: 'pending', audio_path: null, audio_source: null })])} getFileUrl={vi.fn()} />);
    expect(screen.getByText('Đang tạo âm thanh')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nghe 请假' })).toBeDisabled();
  });

  it('a word whose audio failed says there is no audio yet', () => {
    render(<LessonView content={content([word('w1', '请假', { audio_status: 'failed', audio_path: null, audio_source: null })])} getFileUrl={vi.fn()} />);
    expect(screen.getByText('Chưa có âm thanh')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nghe 请假' })).toBeDisabled();
  });

  it('says so when the file cannot be played', async () => {
    render(<LessonView content={content([word('w1', '请假')])} getFileUrl={vi.fn().mockRejectedValue(new Error('x'))} />);
    fireEvent.click(screen.getByRole('button', { name: 'Nghe 请假' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không phát được âm thanh'));
    expect(document.querySelector('[data-playing="true"]')).toBeNull();
  });

  it('a lesson without words has no Từ vựng chip', () => {
    render(<LessonView content={content([])} getFileUrl={vi.fn()} />);
    expect(screen.queryByRole('tab', { name: 'Từ vựng' })).not.toBeInTheDocument();
  });
});
