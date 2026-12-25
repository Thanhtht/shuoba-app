import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi as vitest } from 'vitest';
import { setTrackSink } from '@shuoba/shared';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, makeContent, makeLesson, makeLessons, renderApp } from './test-utils.tsx';

const signedIn = () => vitest.fn().mockResolvedValue(lan);

afterEach(() => setTrackSink(null));

/** Lessons 1-3 done after a completion: lesson 4 open and next. */
const afterCompletion = () => [
  makeLesson(1, { state: 'done' }),
  makeLesson(2, { state: 'done' }),
  makeLesson(3, { state: 'done' }),
  makeLesson(4, { state: 'open', is_next: true }),
  makeLesson(5),
];

describe('lesson screen of a learner (E03-REQ-18..28)', () => {
  it('E03-REQ-24: the steps come in the order Video, Từ vựng, Ghi chú, Kiểm tra and empty ones are hidden', async () => {
    const getLessonContent = vitest.fn().mockResolvedValue(
      makeContent('lesson-3', {
        videos: [{ id: 'v1', kind: 'lecture', title: 'Bài giảng', position: 1, file_path: 'a/b.mp4', size_bytes: 1, duration_seconds: 10 }],
        vocabulary: [{ id: 'w1', position: 1, hanzi: '請假', pinyin: 'qǐngjià', meaning: 'xin nghỉ', audio_status: 'ready', audio_source: 'generated', audio_path: 'a.mp3' }],
        questions: [{ id: 'q1', position: 1, text: 'Câu?', answers: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }] }],
      }),
    );
    renderApp(makeApi({ restoreSession: signedIn(), getLessonContent }), '/lesson/lesson-3');
    await screen.findByRole('tab', { name: 'Video' });
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Video', 'Từ vựng', 'Ghi chú', 'Kiểm tra']);
  });

  it('E03-REQ-19: "Đã học xong" asks once, saves once, then the next lesson opens and progress grows', async () => {
    const markLessonDone = vitest.fn().mockResolvedValue('2026-12-24T00:00:00Z');
    const getCourseLessons = vitest.fn().mockImplementation(async () => (markLessonDone.mock.calls.length > 0 ? afterCompletion() : makeLessons()));
    const api = makeApi({ restoreSession: signedIn(), getCourseLessons, markLessonDone });
    renderApp(api, '/lesson/lesson-3');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đã học xong' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Đã học xong' }));
    await waitFor(() => expect(api.markLessonDone).toHaveBeenCalledTimes(1));
    expect(api.markLessonDone).toHaveBeenCalledWith('lesson-3');
    await user.click(await screen.findByRole('button', { name: 'Bài tiếp theo' }));
    expect(api.getLessonContent).toHaveBeenLastCalledWith('lesson-4');
  });

  it('E03-REQ-23: a failed save says so and keeps the button; it works once the network returns', async () => {
    const markLessonDone = vitest.fn().mockRejectedValueOnce(new ApiError('NETWORK')).mockResolvedValue('2026-12-24T00:00:00Z');
    renderApp(makeApi({ restoreSession: signedIn(), markLessonDone }), '/lesson/lesson-3');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đã học xong' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đã học xong' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối mạng.');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đã học xong' }));
    await waitFor(() => expect(markLessonDone).toHaveBeenCalledTimes(2));
  });

  it('E03-REQ-14: a locked lesson opened by address shows the locked message', async () => {
    const getLessonContent = vitest.fn().mockRejectedValue(new ApiError('LESSON_LOCKED'));
    renderApp(makeApi({ restoreSession: signedIn(), getLessonContent }), '/lesson/lesson-5');
    expect(await screen.findByRole('alert')).toHaveTextContent('Bài này chưa mở');
  });

  it('E03-REQ-28: a completed lesson can be reopened', async () => {
    const api = makeApi({ restoreSession: signedIn() });
    renderApp(api, '/lesson/lesson-1');
    expect(await screen.findByRole('tab', { name: 'Ghi chú' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đã học xong' })).not.toBeInTheDocument();
  });

  it('LESSON_LOCKED on save (a teacher added a lesson) goes back to the course page with the new order', async () => {
    const markLessonDone = vitest.fn().mockRejectedValue(new ApiError('LESSON_LOCKED'));
    renderApp(makeApi({ restoreSession: signedIn(), markLessonDone }), '/lesson/lesson-3');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đã học xong' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đã học xong' }));
    expect(await screen.findByText(/Giáo viên vừa đổi thứ tự bài học/)).toBeInTheDocument();
  });

  it('E03-REQ-26: Tiếp tục ticks the step on this phone, and the tick is back after a reload (AD-42)', async () => {
    const content = makeContent('lesson-3', {
      vocabulary: [{ id: 'w1', position: 1, hanzi: '請假', pinyin: 'qǐngjià', meaning: 'xin nghỉ', audio_status: 'pending', audio_source: null, audio_path: null }],
    });
    const make = () => makeApi({ restoreSession: signedIn(), getLessonContent: vitest.fn().mockResolvedValue(content) });
    const first = renderApp(make(), '/lesson/lesson-3');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tiếp tục' }));
    first.unmount();
    renderApp(make(), '/lesson/lesson-3');
    await user.click(await screen.findByRole('tab', { name: 'Ghi chú' }));
    expect(screen.getByRole('tab', { name: /Từ vựng/ })).toHaveClass('lv-chip-done');
    expect(window.localStorage.getItem(`shuoba.${lan.id}.steps.lesson-3`)).toBe('["vocabulary"]');
  });

  it('E03-REQ-33: opening a course and a lesson, and completing it, send one event each with ids only', async () => {
    const events: Array<{ name: string; properties: Record<string, unknown> }> = [];
    setTrackSink((name, properties) => events.push({ name, properties }));
    const markLessonDone = vitest.fn().mockResolvedValue('2026-12-24T00:00:00Z');
    const getCourseLessons = vitest.fn().mockImplementation(async () => (markLessonDone.mock.calls.length > 0 ? afterCompletion() : makeLessons()));
    renderApp(makeApi({ restoreSession: signedIn(), getCourseLessons, markLessonDone }), '/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Học tiếp' }));
    await user.click(await screen.findByRole('button', { name: 'Đã học xong' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Đã học xong' }));
    await screen.findByRole('button', { name: 'Bài tiếp theo' });
    expect(events).toEqual([
      { name: 'course_opened', properties: { account_id: lan.id, course_id: 'course-1' } },
      { name: 'lesson_opened', properties: { account_id: lan.id, lesson_id: 'lesson-3' } },
      { name: 'lesson_completed', properties: { account_id: lan.id, lesson_id: 'lesson-3' } },
    ]);
  });
});

describe("video (E03-REQ-38, 39, 47)", () => {
  const withVideo = () =>
    vitest.fn().mockResolvedValue(
      makeContent("lesson-3", {
        videos: [
          {
            id: "v1",
            kind: "lecture",
            title: "Bài giảng",
            position: 1,
            file_path: "a/b.mp4",
            size_bytes: 1,
            duration_seconds: 300,
          },
        ],
      }),
    );

  it("shows the learner's own username over the video and sends video events with the account id only", async () => {
    const events: Array<[string, Record<string, unknown>]> = [];
    setTrackSink((name, properties) => events.push([name, properties]));
    localStorage.clear();
    renderApp(
      makeApi({ restoreSession: signedIn(), getLessonContent: withVideo() }),
      "/lesson/lesson-3",
    );
    const el = (await screen.findByLabelText("Bài giảng", {
      selector: "video",
    })) as HTMLVideoElement;
    expect(document.querySelectorAll(".lv-watermark")).toHaveLength(2);
    expect(
      Array.from(document.querySelectorAll(".lv-watermark")).map(
        (m) => m.textContent,
      ),
    ).toEqual(["lan.nguyen", "lan.nguyen"]);
    el.play = vitest.fn().mockResolvedValue(undefined);
    el.dispatchEvent(new Event("play"));
    el.dispatchEvent(new Event("ended"));
    const videoEvents = events.filter(([name]) => name.startsWith("video_"));
    expect(videoEvents).toEqual([
      [
        "video_started",
        { account_id: "acc-lan", lesson_id: "lesson-3", video_id: "v1" },
      ],
      [
        "video_finished",
        { account_id: "acc-lan", lesson_id: "lesson-3", video_id: "v1" },
      ],
    ]);
  });

  it("keeps the position under a key with the account id, so two learners on one phone do not mix", async () => {
    localStorage.clear();
    localStorage.setItem("shuoba.acc-lan.video.v1", "130");
    localStorage.setItem("shuoba.acc-other.video.v1", "40");
    renderApp(
      makeApi({ restoreSession: signedIn(), getLessonContent: withVideo() }),
      "/lesson/lesson-3",
    );
    const el = (await screen.findByLabelText("Bài giảng", {
      selector: "video",
    })) as HTMLVideoElement;
    Object.defineProperty(el, "duration", { configurable: true, value: 300 });
    el.dispatchEvent(new Event("loadedmetadata"));
    expect(el.currentTime).toBe(130);
  });
});

describe('no connection (E03-REQ-32, AD-41)', () => {
  it('a stored session with no signal shows the offline screen with "Thử lại", never the login screen', async () => {
    const restoreSession = vitest.fn().mockRejectedValueOnce(new ApiError('NETWORK')).mockResolvedValue(lan);
    renderApp(makeApi({ restoreSession }), '/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Mất kết nối mạng');
    expect(screen.queryByRole('heading', { name: 'Đăng nhập' })).not.toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Thanh điều hướng' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('shows the offline bar while the phone has no connection', async () => {
    renderApp(makeApi({ restoreSession: signedIn() }), '/');
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    act(() => {
      window.dispatchEvent(new Event('offline'));
    });
    expect(await screen.findByText('Mất kết nối mạng. Kiểm tra wifi hoặc 4G.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tài khoản' })).toBeInTheDocument();
  });
});
