import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi as vitest } from 'vitest';
import { setTrackSink, type ReviewWordRow } from '@shuoba/shared';
import { buildRound, dedupeWords, ROUND_SIZE } from './lib/review.ts';
import { lan, makeApi, makeCourse, makeLesson, renderApp } from './test-utils.tsx';

afterEach(() => setTrackSink(null));

const word = (n: number, overrides: Partial<ReviewWordRow> = {}): ReviewWordRow => ({
  id: `w${n}`,
  hanzi: `字${n}`,
  pinyin: `zi${n}`,
  meaning: `nghĩa ${n}`,
  audio_status: 'ready',
  audio_path: `a/${n}.mp3`,
  ...overrides,
});
const words = (count: number) => Array.from({ length: count }, (_, i) => word(i + 1));
const signedIn = () => vitest.fn().mockResolvedValue(lan);

describe('round building (E03-REQ-49, AD-40)', () => {
  it('E03-REQ-49: 35 words give a round of 20; 8 words give 8', () => {
    expect(buildRound(words(35), new Set())).toHaveLength(ROUND_SIZE);
    expect(buildRound(words(8), new Set())).toHaveLength(8);
  });
  it('AD-40: words not yet shown come first, then the rest', () => {
    const seen = new Set<string>();
    const first = buildRound(words(25), seen);
    const second = buildRound(words(25), seen);
    const firstIds = new Set(first.map((w) => w.id));
    const fresh = second.filter((w) => !firstIds.has(w.id));
    expect(fresh).toHaveLength(5);
    // The 5 unseen words are all in the second round; the other 15 are repeats.
    expect(new Set(second.map((w) => w.id)).size).toBe(20);
  });
  it('AD-40: identical words count once', () => {
    const rows = [word(1), word(1, { id: 'copy', audio_status: 'pending', audio_path: null }), word(2)];
    expect(dedupeWords(rows).map((w) => w.id)).toEqual(['w1', 'w2']);
  });
  it('keeps the copy that has audio', () => {
    const rows = [word(1, { id: 'a', audio_status: 'pending', audio_path: null }), word(1, { id: 'b' })];
    expect(dedupeWords(rows).map((w) => w.id)).toEqual(['b']);
  });
});

describe('word review screen (S12, E03-REQ-48..59)', () => {
  it('E03-REQ-50..51: the front shows only the characters; a tap shows pinyin, meaning and the audio button', async () => {
    const api = makeApi({ restoreSession: signedIn(), getReviewWords: vitest.fn().mockResolvedValue([word(1)]) });
    renderApp(api, '/review');
    expect(await screen.findByText('字1')).toBeInTheDocument();
    expect(screen.queryByText('zi1')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đã nhớ' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Lật thẻ để xem nghĩa' }));
    expect(screen.getByText('zi1')).toBeInTheDocument();
    expect(screen.getByText('nghĩa 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nghe 字1' })).toBeEnabled();
    expect(api.getReviewWords).toHaveBeenCalledWith('course-1');
  });

  it('E03-REQ-52: the audio button plays the word file', async () => {
    const play = vitest.fn().mockResolvedValue(undefined);
    const created: string[] = [];
    vitest.stubGlobal(
      'Audio',
      class {
        constructor(url: string) {
          created.push(url);
        }
        play = play;
        pause = vitest.fn();
      },
    );
    try {
      const api = makeApi({ restoreSession: signedIn(), getReviewWords: vitest.fn().mockResolvedValue([word(1)]) });
      renderApp(api, '/review');
      await userEvent.click(await screen.findByRole('button', { name: 'Lật thẻ để xem nghĩa' }));
      await userEvent.click(screen.getByRole('button', { name: 'Nghe 字1' }));
      expect(api.getFileUrl).toHaveBeenCalledWith('lesson-audio', 'a/1.mp3');
      expect(created).toEqual(['https://files.test/x']);
      expect(play).toHaveBeenCalled();
    } finally {
      vitest.unstubAllGlobals();
    }
  });

  it('a word without audio still shows, with the audio button off', async () => {
    const rows = [word(1, { audio_status: 'pending', audio_path: null })];
    renderApp(makeApi({ restoreSession: signedIn(), getReviewWords: vitest.fn().mockResolvedValue(rows) }), '/review');
    await userEvent.click(await screen.findByRole('button', { name: 'Lật thẻ để xem nghĩa' }));
    expect(screen.getByRole('button', { name: 'Nghe 字1' })).toBeDisabled();
    expect(screen.getByText('Đang tạo âm thanh')).toBeInTheDocument();
  });

  it('E03-REQ-53..55, E03-REQ-59: "Chưa nhớ" returns a word at the end; the round ends with "Ôn lượt nữa" and one event', async () => {
    const events: [string, unknown][] = [];
    setTrackSink((name, props) => events.push([name, props]));
    const rows = words(3);
    renderApp(makeApi({ restoreSession: signedIn(), getReviewWords: vitest.fn().mockResolvedValue(rows) }), '/review');
    const user = userEvent.setup();
    const shown: string[] = [];
    async function turn(remembered: boolean) {
      const card = await screen.findByTestId('flash-card');
      shown.push(within(card).getAllByText(/^字\d$/)[0]!.textContent!);
      await user.click(within(card).getByRole('button', { name: 'Lật thẻ để xem nghĩa' }));
      await user.click(screen.getByRole('button', { name: remembered ? 'Đã nhớ' : 'Chưa nhớ' }));
    }
    await turn(false); // first word comes back
    await turn(true);
    await turn(true);
    await turn(true); // the first word again, now remembered
    expect(shown[3]).toBe(shown[0]);
    expect(await screen.findByText('Bạn đã ôn xong lượt này!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ôn lượt nữa' })).toBeInTheDocument();
    expect(events.filter(([name]) => name === 'review_round_finished')).toEqual([['review_round_finished', { account_id: 'acc-lan', course_id: 'course-1' }]]);
    await user.click(screen.getByRole('button', { name: 'Ôn lượt nữa' }));
    expect(await screen.findByTestId('flash-card')).toBeInTheDocument();
  });

  it('E03-REQ-56: no word to review says so and goes back to the course', async () => {
    renderApp(makeApi({ restoreSession: signedIn() }), '/review');
    expect(await screen.findByText('Các bài đã mở chưa có từ nào để ôn. Hãy học thêm bài nhé.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Về khoá học' }));
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('E03-REQ-57: a review never marks a lesson done', async () => {
    const api = makeApi({ restoreSession: signedIn(), getReviewWords: vitest.fn().mockResolvedValue(words(1)) });
    renderApp(api, '/review');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Lật thẻ để xem nghĩa' }));
    await user.click(screen.getByRole('button', { name: 'Đã nhớ' }));
    await screen.findByText('Bạn đã ôn xong lượt này!');
    expect(api.markLessonDone).not.toHaveBeenCalled();
  });

  it('an expired course has no review', async () => {
    const api = makeApi({
      restoreSession: signedIn(),
      getMyCourses: vitest.fn().mockResolvedValue([makeCourse({ is_expired: true })]),
    });
    renderApp(api, '/review');
    expect(await screen.findByText('Khoá học đã hết hạn hoặc chưa có. Hãy quay lại trang khoá học.')).toBeInTheDocument();
    expect(api.getReviewWords).not.toHaveBeenCalled();
  });

  it('a failed load shows a retry', async () => {
    const getReviewWords = vitest.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValue(words(1));
    renderApp(makeApi({ restoreSession: signedIn(), getReviewWords }), '/review');
    await userEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('字1')).toBeInTheDocument();
  });

  it('the "Ôn từ vựng" tab opens the review, and the finished-course card does too (E03-REQ-58)', async () => {
    const done = [makeLesson(1, { state: 'done' }), makeLesson(2, { state: 'done' })];
    const api = makeApi({
      restoreSession: signedIn(),
      getCourseLessons: vitest.fn().mockResolvedValue(done),
      getReviewWords: vitest.fn().mockResolvedValue(words(2)),
    });
    renderApp(api, '/');
    await userEvent.click(await screen.findByText('Bạn đã học hết 2 bài. Ôn lại từ vựng nhé'));
    expect(await screen.findByTestId('flash-card')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Khoá học' }));
    await screen.findByText('Bạn đã học hết 2 bài. Ôn lại từ vựng nhé');
    await userEvent.click(screen.getByRole('link', { name: 'Ôn từ vựng' }));
    expect(await screen.findByTestId('flash-card')).toBeInTheDocument();
  });
});
