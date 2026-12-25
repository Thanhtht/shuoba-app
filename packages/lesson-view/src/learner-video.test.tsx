import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LessonView, type LessonLearner } from './LessonView.tsx';
import type { PlayerFullscreen } from './fullscreen.ts';
import type { LessonContent, LessonVideo } from './types.ts';

const video = (n: number, overrides: Partial<LessonVideo> = {}): LessonVideo => ({
  id: `v${n}`,
  kind: 'lecture',
  title: `Phần ${n}`,
  position: n,
  file_path: `c/l/v${n}.mp4`,
  size_bytes: 10,
  duration_seconds: 300,
  ...overrides,
});

function content(videos: LessonVideo[]): LessonContent {
  return {
    lesson: { id: 'l1', course_id: 'c1', name: 'Xin nghỉ phép', short_description: null, status: 'published', position: 4 },
    notes: null,
    videos,
    vocabulary: [],
    questions: [],
  };
}

function fullscreenAdapter(overrides: Partial<PlayerFullscreen> = {}): PlayerFullscreen {
  return { canElementFullscreen: () => true, enter: vi.fn().mockResolvedValue(undefined), exit: vi.fn().mockResolvedValue(undefined), isActive: () => false, onChange: () => () => undefined, ...overrides };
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
    fullscreen: fullscreenAdapter(),
    onVideoEvent: vi.fn(),
    ...overrides,
  };
}

function setNumber(element: HTMLVideoElement, name: 'duration' | 'currentTime' | 'videoWidth' | 'videoHeight', value: number) {
  Object.defineProperty(element, name, { configurable: true, writable: true, value });
}

/** jsdom has no media engine: give the video element a length and play/pause that fire the events. */
function prepare(element: HTMLVideoElement, duration = 300) {
  setNumber(element, 'duration', duration);
  setNumber(element, 'videoWidth', 1280);
  setNumber(element, 'videoHeight', 720);
  setNumber(element, 'currentTime', 0);
  let paused = true;
  Object.defineProperty(element, 'paused', { configurable: true, get: () => paused });
  element.play = vi.fn(() => {
    paused = false;
    fireEvent.play(element);
    return Promise.resolve();
  });
  element.pause = vi.fn(() => {
    paused = true;
    fireEvent.pause(element);
  });
  fireEvent.loadedMetadata(element);
}

async function videoElement(): Promise<HTMLVideoElement> {
  return (await screen.findByLabelText(/^Phần \d$/, { selector: 'video' })) as HTMLVideoElement;
}

const getFileUrl = vi.fn();

beforeEach(() => {
  getFileUrl.mockReset().mockResolvedValue('https://files.test/v.mp4');
});
afterEach(() => vi.useRealTimers());

describe('protected video for a learner', () => {
  it('E03-REQ-34: does not play before the learner taps play', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner()} />);
    const el = await videoElement();
    prepare(el);
    expect(el.play).not.toHaveBeenCalled();
    expect(el.autoplay).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    expect(el.play).toHaveBeenCalledTimes(1);
  });

  it('E03-REQ-39: shows the username in the bottom right corner, plus a second one that moves', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner()} />);
    await videoElement();
    const marks = document.querySelectorAll('.lv-watermark');
    expect(marks).toHaveLength(2);
    expect(Array.from(marks).every((m) => m.textContent === 'an.nguyen')).toBe(true);
    expect(document.querySelector('.lv-watermark-fixed')).not.toBeNull();
  });

  it('E03-REQ-40: the second username changes place about every 30 seconds and stays inside the picture', async () => {
    const l = learner();
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el);
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    const moving = document.querySelector<HTMLElement>('.lv-watermark-moving')!;
    const seen = new Set<string>([moving.style.left + moving.style.top]);
    for (let i = 0; i < 4; i += 1) {
      act(() => void vi.advanceTimersByTime(30_000));
      const left = parseFloat(moving.style.left);
      const top = parseFloat(moving.style.top);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left).toBeLessThanOrEqual(60);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(top).toBeLessThanOrEqual(70);
      seen.add(moving.style.left + moving.style.top);
    }
    expect(seen.size).toBeGreaterThan(1);
    // Not before 30 seconds.
    const before = moving.style.left + moving.style.top;
    act(() => void vi.advanceTimersByTime(29_000));
    expect(moving.style.left + moving.style.top).toBe(before);
  });

  it('INV-2: no username means no playback', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ username: '  ' })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Không phát được video.');
    expect(document.querySelector('video')).toBeNull();
    expect(getFileUrl).not.toHaveBeenCalled();
  });

  it('the teacher preview shows no username and keeps playing', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} />);
    await videoElement();
    expect(document.querySelector('.lv-watermark')).toBeNull();
  });

  it('E03-REQ-43: no native controls, download, picture-in-picture, casting or long-press menu', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner()} />);
    const el = await videoElement();
    expect(el.hasAttribute('controls')).toBe(false);
    expect(el.getAttribute('controlslist')).toContain('nodownload');
    expect(el.hasAttribute('disablepictureinpicture')).toBe(true);
    expect(el.hasAttribute('disableremoteplayback')).toBe(true);
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    el.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });

  it('E03-REQ-38: continues from the saved position', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ getPosition: vi.fn().mockReturnValue(130) })} />);
    const el = await videoElement();
    prepare(el);
    expect(el.currentTime).toBe(130);
  });

  it('E03-REQ-38: a saved position beyond the length counts as zero', async () => {
    const l = learner({ getPosition: vi.fn().mockReturnValue(900) });
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el, 300);
    expect(el.currentTime).toBe(0);
    expect(l.savePosition).toHaveBeenCalledWith('v1', 0);
  });

  it('E03-REQ-38: saves every 5 seconds, on pause and when the page is hidden; clears at the end', async () => {
    const l = learner();
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el);
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    setNumber(el, 'currentTime', 3);
    fireEvent.timeUpdate(el);
    expect(l.savePosition).not.toHaveBeenCalled();
    setNumber(el, 'currentTime', 5.2);
    fireEvent.timeUpdate(el);
    expect(l.savePosition).toHaveBeenLastCalledWith('v1', 5.2);
    setNumber(el, 'currentTime', 7);
    fireEvent.pause(el);
    expect(l.savePosition).toHaveBeenLastCalledWith('v1', 7);
    setNumber(el, 'currentTime', 8);
    fireEvent.timeUpdate(el);
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    expect(l.savePosition).toHaveBeenLastCalledWith('v1', 8);
    fireEvent.ended(el);
    expect(l.savePosition).toHaveBeenLastCalledWith('v1', 0);
  });

  it('E03-REQ-38: saves the position when the learner leaves the screen', async () => {
    const l = learner();
    const { unmount } = render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el);
    setNumber(el, 'currentTime', 2);
    fireEvent.timeUpdate(el);
    unmount();
    expect(l.savePosition).toHaveBeenLastCalledWith('v1', 2);
  });

  it('E03-REQ-37: suggests part 2 when part 1 ends and does not play it', async () => {
    const l = learner();
    render(<LessonView content={content([video(1), video(2)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el);
    expect(screen.queryByRole('status')).toBeNull();
    fireEvent.ended(el);
    expect(screen.getByRole('status')).toHaveTextContent('Phần tiếp theo: Phần 2');
    fireEvent.click(screen.getByRole('button', { name: 'Xem phần 2' }));
    const second = await screen.findByLabelText('Phần 2', { selector: 'video' });
    prepare(second as HTMLVideoElement);
    expect((second as HTMLVideoElement).play).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('E03-REQ-37: the last part has no suggestion', async () => {
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner()} />);
    const el = await videoElement();
    prepare(el);
    fireEvent.ended(el);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('E03-REQ-44: an expired link is replaced by a new one and playback continues from the same position', async () => {
    getFileUrl.mockResolvedValueOnce('https://files.test/old').mockResolvedValueOnce('https://files.test/new');
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner()} />);
    const el = await videoElement();
    prepare(el);
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    setNumber(el, 'currentTime', 130);
    fireEvent.timeUpdate(el);
    fireEvent.error(el);
    await waitFor(() => expect(getFileUrl).toHaveBeenLastCalledWith('lesson-videos', 'c/l/v1.mp4', { fresh: true }));
    await waitFor(() => expect(document.querySelector('video')?.getAttribute('src')).toBe('https://files.test/new'));
    const next = document.querySelector('video')!;
    prepare(next);
    expect(next.currentTime).toBe(130);
    expect(next.play).toHaveBeenCalled(); // it was playing when the link ended
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('E03-REQ-45: when the new link fails too, shows the message and "Thử lại"; the retry works', async () => {
    const l = learner();
    getFileUrl.mockResolvedValueOnce('https://files.test/old').mockRejectedValueOnce(new Error('offline'));
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    fireEvent.error(el);
    expect(await screen.findByText('Không phát được video.')).toBeInTheDocument();
    expect(l.onVideoEvent).toHaveBeenCalledWith('failed', 'v1');
    getFileUrl.mockResolvedValueOnce('https://files.test/again');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(document.querySelector('video')?.getAttribute('src')).toBe('https://files.test/again'));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('E03-REQ-47: one event for start, end and failure, never a second start', async () => {
    const l = learner();
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={l} />);
    const el = await videoElement();
    prepare(el);
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tạm dừng' }));
    fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
    fireEvent.ended(el);
    expect((l.onVideoEvent as ReturnType<typeof vi.fn>).mock.calls).toEqual([
      ['started', 'v1'],
      ['finished', 'v1'],
    ]);
  });
});

describe('full screen of the player', () => {
  it('E03-REQ-41: Android: the container (video + usernames + controls) goes full screen, not the video', async () => {
    const fullscreen = fullscreenAdapter();
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ fullscreen })} />);
    await videoElement();
    fireEvent.click(screen.getByRole('button', { name: 'Toàn màn hình' }));
    await waitFor(() => expect(fullscreen.enter).toHaveBeenCalled());
    const container = (fullscreen.enter as ReturnType<typeof vi.fn>).mock.calls[0]![0] as HTMLElement;
    expect(container.classList.contains('lv-player')).toBe(true);
    expect(container.querySelectorAll('.lv-watermark')).toHaveLength(2);
    expect(container.querySelector('.lv-player-bar')).not.toBeNull();
    expect(await screen.findByRole('button', { name: 'Thoát toàn màn hình' })).toBeInTheDocument();
  });

  it('E03-REQ-42: iPhone: the player fills the page, turns by 90 degrees on an upright phone and asks to rotate', async () => {
    const fullscreen = fullscreenAdapter({ canElementFullscreen: () => false });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ fullscreen })} />);
    const el = await videoElement();
    prepare(el);
    fireEvent.click(screen.getByRole('button', { name: 'Toàn màn hình' }));
    const container = document.querySelector('.lv-player')!;
    await waitFor(() => expect(container).toHaveClass('lv-player-page', 'lv-player-rotated'));
    expect(fullscreen.enter).not.toHaveBeenCalled();
    expect(screen.getByText('Xoay ngang điện thoại để xem rõ hơn')).toBeInTheDocument();
    expect(container.querySelectorAll('.lv-watermark')).toHaveLength(2);
    // Phone held sideways: shown straight.
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 844 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 390 });
    fireEvent(window, new Event('resize'));
    await waitFor(() => expect(container).not.toHaveClass('lv-player-rotated'));
    expect(container).toHaveClass('lv-player-page');
    // Leave.
    fireEvent.click(screen.getByRole('button', { name: 'Thoát toàn màn hình' }));
    await waitFor(() => expect(container).not.toHaveClass('lv-player-page'));
  });

  it('a portrait video is never turned', async () => {
    const fullscreen = fullscreenAdapter({ canElementFullscreen: () => false });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844 });
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ fullscreen })} />);
    const el = await videoElement();
    prepare(el);
    setNumber(el, 'videoWidth', 720);
    setNumber(el, 'videoHeight', 1280);
    fireEvent.loadedMetadata(el);
    fireEvent.click(screen.getByRole('button', { name: 'Toàn màn hình' }));
    await waitFor(() => expect(document.querySelector('.lv-player')).toHaveClass('lv-player-page'));
    expect(document.querySelector('.lv-player')).not.toHaveClass('lv-player-rotated');
  });

  it('falls back to filling the page when the browser refuses full screen', async () => {
    const fullscreen = fullscreenAdapter({ enter: vi.fn().mockRejectedValue(new Error('no')) });
    render(<LessonView content={content([video(1)])} getFileUrl={getFileUrl} learner={learner({ fullscreen })} />);
    await videoElement();
    fireEvent.click(screen.getByRole('button', { name: 'Toàn màn hình' }));
    await waitFor(() => expect(document.querySelector('.lv-player')).toHaveClass('lv-player-page'));
  });
});
