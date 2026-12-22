import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import type { VideoUploadRow } from './lib/api.ts';
import { makeApi, makeLessonContent, renderApp } from './test-utils.tsx';

// The file check reads real MP4 headers (tested in video-check.test.ts); here the answer is chosen per test.
const inspect = vitest.hoisted(() => vitest.fn());
vitest.mock('./lib/videoCheck.ts', async (original) => ({ ...(await original<typeof import('./lib/videoCheck.ts')>()), inspectVideoFile: inspect }));

const MB = 1024 * 1024;
const lecture = { id: 'v1', kind: 'lecture' as const, title: 'Chào và xin phép', position: 1, file_path: 'a/b/c/v1.mp4', size_bytes: 12 * MB, duration_seconds: 365 };
const situation = { id: 'v2', kind: 'situation' as const, title: 'Gặp tổ trưởng', position: 2, file_path: 'a/b/c/v2.mp4', size_bytes: 8 * MB, duration_seconds: null };
const lessonInfo = { id: 'l1', course_id: 'course-1', name: 'Chào hỏi đồng nghiệp', short_description: null, status: 'draft' as const, position: 1 };
const PAGE = '/courses/course-1/lessons/l1';

function mp4(name = 'bai-1.mp4', size = 3 * MB): File {
  const file = new File([new Uint8Array(8)], name, { type: 'video/mp4' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
}

/** A fake upload that the test steers: progress, success and failure. */
function steerableUpload() {
  let report: (s: { percent: number; waiting: boolean }) => void = () => {};
  let finish: () => void = () => {};
  let fail: (e: unknown) => void = () => {};
  const abort = vitest.fn().mockResolvedValue(undefined);
  const send = vitest.fn((_path: string, _file: File, onStatus: typeof report) => {
    report = onStatus;
    return {
      done: new Promise<void>((resolve, reject) => {
        finish = resolve;
        fail = reject;
      }),
      abort,
    };
  });
  return { send, abort, progress: (percent: number, waiting = false) => act(() => report({ percent, waiting })), finish: () => act(() => finish()), fail: (e: unknown) => act(() => fail(e)) };
}

function pageApi(overrides: Parameters<typeof makeApi>[0] = {}, videos = [lecture, situation]) {
  return makeApi({ getLessonContent: vitest.fn().mockResolvedValue(makeLessonContent({ lesson: lessonInfo, videos })), ...overrides });
}

async function openAddDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Thêm video' }));
  return screen.getByRole('dialog');
}

describe('A03 lesson detail: Video tab (E02-REQ-25..37, 64)', () => {
  it('lists the videos in order with type, length and size, on the first tab', async () => {
    renderApp(pageApi(), PAGE);
    const row = (await screen.findByText('Chào và xin phép')).closest('tr')!;
    expect(screen.getByRole('tab', { name: 'Video', selected: true })).toBeInTheDocument();
    expect(within(row).getByText('Bài giảng')).toBeInTheDocument();
    expect(within(row).getByText('6:05')).toBeInTheDocument();
    expect(within(row).getByText('12 MB')).toBeInTheDocument();
    const second = screen.getByText('Gặp tổ trưởng').closest('tr')!;
    expect(within(second).getByText('Tình huống')).toBeInTheDocument();
    expect(within(second).getByText('—')).toBeInTheDocument();
  });

  it('shows the empty state with a button to add the first video', async () => {
    renderApp(pageApi({}, []), PAGE);
    expect(await screen.findByRole('button', { name: 'Bài này chưa có video nào. Thêm video đầu tiên' })).toBeInTheDocument();
  });

  it('E02-REQ-31: the HandBrake guide is linked beside the upload button', async () => {
    renderApp(pageApi(), PAGE);
    const link = await screen.findByRole('link', { name: 'Hướng dẫn nén video bằng HandBrake' });
    expect(link).toHaveAttribute('href', '/huong-dan-handbrake.html');
  });

  it('E02-REQ-25, 26: uploads the picked file, shows the percentage, then refreshes the list', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: 410 });
    const steer = steerableUpload();
    const api = pageApi({ sendVideoFile: steer.send as never });
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.selectOptions(within(dialog).getByLabelText('Loại video'), 'situation');
    await user.type(within(dialog).getByLabelText('Tên video'), '  Phần 2  ');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4('p2.mp4', 5 * MB));
    expect(await within(dialog).findByText('Tệp hợp lệ: 5 MB.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Tải lên' }));

    expect(api.startVideoUpload).toHaveBeenCalledWith({ lessonId: 'l1', title: 'Phần 2', kind: 'situation', sizeBytes: 5 * MB });
    await waitFor(() => expect(steer.send).toHaveBeenCalledWith('center-a/course-1/lesson-1/up-1.mp4', expect.any(File), expect.any(Function)));
    steer.progress(42);
    expect(await screen.findByText('Đang tải lên 42%')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Phần 2' })).toHaveAttribute('aria-valuenow', '42');

    steer.finish();
    await waitFor(() => expect(api.finishVideoUpload).toHaveBeenCalledWith('up-1', 410));
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
  });

  it('E02-REQ-27: while the network is down the row says it continues by itself', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const steer = steerableUpload();
    renderApp(pageApi({ sendVideoFile: steer.send as never }), PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Mạng yếu');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(steer.send).toHaveBeenCalled());
    steer.progress(50, true);
    expect(await screen.findByText('Mất kết nối mạng. Video sẽ tự tải tiếp khi có mạng lại.')).toBeInTheDocument();
    steer.progress(60, false);
    expect(await screen.findByText('Đang tải lên 60%')).toBeInTheDocument();
  });

  it('E02-REQ-28: closing or reloading the tab asks for confirmation while an upload runs, and not afterwards', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const steer = steerableUpload();
    renderApp(pageApi({ sendVideoFile: steer.send as never }), PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const idle = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(idle);
    expect(idle.defaultPrevented).toBe(false);

    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Đang tải');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(steer.send).toHaveBeenCalled());
    const running = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(running);
    expect(running.defaultPrevented).toBe(true);

    steer.finish();
    await waitFor(() => expect(screen.queryByRole('progressbar')).not.toBeInTheDocument());
    const done = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(done);
    expect(done.defaultPrevented).toBe(false);
  });

  it.each([
    ['NOT_MP4', 'Tệp này không phải MP4'],
    ['NOT_H264', 'HEVC'],
    ['NOT_AAC', 'AAC'],
    ['UNREADABLE', 'Không đọc được tệp này'],
  ])('E02-REQ-29, 30: refuses a file (%s) with the reason, the fix and the guide link; nothing is started', async (reason, text) => {
    inspect.mockResolvedValue({ ok: false, reason });
    const api = pageApi();
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Từ iPhone');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4('iphone.mov'));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(text);
    expect(within(dialog).getByRole('alert')).toHaveTextContent('HandBrake');
    expect(within(dialog).getByRole('link', { name: 'Hướng dẫn nén video bằng HandBrake' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Tải lên' })).toBeDisabled();
    expect(api.startVideoUpload).not.toHaveBeenCalled();
  });

  it('E02-REQ-29: a file above the limit is refused with its size and the limit', async () => {
    inspect.mockResolvedValue({ ok: false, reason: 'TOO_LARGE' });
    renderApp(pageApi(), PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4('lon.mp4', 73 * MB));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Tệp nặng 73 MB, vượt giới hạn 50 MB');
  });

  it('shows the server refusal when the upload cannot start (E02-REQ-29: the server refuses too)', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const api = pageApi({ startVideoUpload: vitest.fn().mockRejectedValue(new ApiError('VIDEO_TOO_LARGE')) });
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Lớn');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Video lớn hơn dung lượng cho phép');
  });

  it('asks for a title before uploading', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const api = pageApi();
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    expect(await within(dialog).findByText('Hãy nhập tên video.')).toBeInTheDocument();
    expect(api.startVideoUpload).not.toHaveBeenCalled();
  });

  it('a failed upload offers "Thử lại" and "Huỷ"; retrying sends the file again', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const steer = steerableUpload();
    const api = pageApi({ sendVideoFile: steer.send as never });
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Hỏng');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(steer.send).toHaveBeenCalledTimes(1));
    steer.fail(new Error('offline'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải xong. Mất kết nối mạng');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(steer.send).toHaveBeenCalledTimes(2));
  });

  it('cancelling a running upload stops it and cancels the row; the old files stay (E02-REQ-34)', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: null });
    const steer = steerableUpload();
    const api = pageApi({ sendVideoFile: steer.send as never });
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    const dialog = await openAddDialog(user);
    await user.type(within(dialog).getByLabelText('Tên video'), 'Huỷ giữa chừng');
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4());
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(steer.send).toHaveBeenCalled());
    await user.click(await screen.findByRole('button', { name: 'Huỷ' }));
    await waitFor(() => expect(api.cancelVideoUpload).toHaveBeenCalledWith('up-1'));
    expect(steer.abort).toHaveBeenCalled();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('E02-REQ-33: replacing keeps the title and starts an upload for that video', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: 99 });
    const steer = steerableUpload();
    const api = pageApi({ sendVideoFile: steer.send as never });
    renderApp(api, PAGE);
    const user = userEvent.setup({ applyAccept: false });
    await user.click(await screen.findByRole('button', { name: 'Thay tệp Chào và xin phép' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByLabelText('Tên video')).not.toBeInTheDocument();
    await user.upload(within(dialog).getByLabelText(/Tệp video/), mp4('moi.mp4', 9 * MB));
    await user.click(await within(dialog).findByRole('button', { name: 'Tải lên' }));
    expect(api.startVideoUpload).toHaveBeenCalledWith({ lessonId: 'l1', title: 'Chào và xin phép', kind: 'lecture', sizeBytes: 9 * MB, videoId: 'v1' });
    expect(await screen.findByText('Thay tệp cho Chào và xin phép')).toBeInTheDocument();
  });

  it('E02-REQ-32: saves a new title and type at once', async () => {
    const api = pageApi();
    renderApp(api, PAGE);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Sửa Gặp tổ trưởng' }));
    const dialog = screen.getByRole('dialog');
    await user.clear(within(dialog).getByLabelText('Tên video'));
    await user.type(within(dialog).getByLabelText('Tên video'), 'Gặp quản lý');
    await user.selectOptions(within(dialog).getByLabelText('Loại video'), 'lecture');
    await user.click(within(dialog).getByRole('button', { name: 'Lưu video' }));
    expect(api.updateVideo).toHaveBeenCalledWith('v2', { title: 'Gặp quản lý', kind: 'lecture' });
    expect(await screen.findByText('Đã lưu video.')).toBeInTheDocument();
  });

  it('E02-REQ-32: saves the order of the videos in one step', async () => {
    const api = pageApi();
    renderApp(api, PAGE);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Chuyển xuống Chào và xin phép' }));
    expect(api.reorderVideos).toHaveBeenCalledWith('l1', ['v2', 'v1']);
  });

  it('E02-REQ-35: deleting asks first, says it is final, then deletes', async () => {
    const api = pageApi();
    renderApp(api, PAGE);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Xoá Gặp tổ trưởng' }));
    const dialog = screen.getByRole('alertdialog');
    expect(dialog).toHaveTextContent('xoá hẳn và không lấy lại được');
    await user.click(within(dialog).getByRole('button', { name: 'Xoá video' }));
    expect(api.deleteVideo).toHaveBeenCalledWith('v2');
    expect(await screen.findByText('Đã xoá video.')).toBeInTheDocument();
  });

  it('E02-REQ-17: deleting the last content of a live lesson shows the reason', async () => {
    const api = pageApi({ deleteVideo: vitest.fn().mockRejectedValue(new ApiError('LAST_CONTENT')) }, [lecture]);
    renderApp(api, PAGE);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Xoá Chào và xin phép' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xoá video' }));
    expect(await within(screen.getByRole('alertdialog')).findByRole('alert')).toHaveTextContent('hãy ẩn bài');
  });

  it('E02-REQ-37: publishing during an upload shows why it is refused', async () => {
    const api = pageApi({ setLessonStatus: vitest.fn().mockRejectedValue(new ApiError('UPLOAD_IN_PROGRESS')) });
    renderApp(api, PAGE);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng bài' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Đăng bài' }));
    expect(await within(screen.getByRole('alertdialog')).findByRole('alert')).toHaveTextContent('video tải lên dở dang');
  });
});

describe('E02-REQ-64: an upload left by a closed tab', () => {
  const row: VideoUploadRow = { id: 'old-1', video_id: null, kind: 'lecture', title: 'Dở dang', size_bytes: 20 * MB, file_path: 'center-a/course-1/l1/old-1.mp4', created_at: '', file_stored: false };

  it('offers "Tải tiếp" and "Huỷ"; "Huỷ" removes it', async () => {
    const api = pageApi({ listVideoUploads: vitest.fn().mockResolvedValue([row]) });
    renderApp(api, PAGE);
    expect(await screen.findByText('Video "Dở dang" chưa tải xong.')).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Huỷ' }));
    await waitFor(() => expect(api.cancelVideoUpload).toHaveBeenCalledWith('old-1'));
  });

  it('"Tải tiếp" with the same file continues the same upload (same stored name)', async () => {
    inspect.mockResolvedValue({ ok: true, durationSeconds: 120 });
    const steer = steerableUpload();
    const api = pageApi({ listVideoUploads: vitest.fn().mockResolvedValue([row]), sendVideoFile: steer.send as never });
    renderApp(api, PAGE);
    await screen.findByText('Video "Dở dang" chưa tải xong.');
    await userEvent.setup({ applyAccept: false }).upload(screen.getByLabelText('Tải tiếp Dở dang'), mp4('dodang.mp4', 20 * MB));
    await waitFor(() => expect(steer.send).toHaveBeenCalledWith('center-a/course-1/l1/old-1.mp4', expect.any(File), expect.any(Function)));
    expect(api.startVideoUpload).not.toHaveBeenCalled();
    steer.finish();
    await waitFor(() => expect(api.finishVideoUpload).toHaveBeenCalledWith('old-1', 120));
  });

  it('refuses a different file (another size) and says so', async () => {
    const api = pageApi({ listVideoUploads: vitest.fn().mockResolvedValue([row]) });
    renderApp(api, PAGE);
    await screen.findByText('Video "Dở dang" chưa tải xong.');
    await userEvent.setup({ applyAccept: false }).upload(screen.getByLabelText('Tải tiếp Dở dang'), mp4('khac.mp4', 7 * MB));
    expect(await screen.findByText(/Đây không phải tệp lúc trước/)).toBeInTheDocument();
    expect(api.sendVideoFile).not.toHaveBeenCalled();
  });

  it('finishes by itself an upload whose last part arrived before the tab closed', async () => {
    const api = pageApi({ listVideoUploads: vitest.fn().mockResolvedValue([{ ...row, file_stored: true }]) });
    renderApp(api, PAGE);
    await waitFor(() => expect(api.finishVideoUpload).toHaveBeenCalledWith('old-1', null));
  });
});

// The lesson view in the preview plays the stored files through links (BR-07).
describe('E02-REQ-23: the phone-frame preview plays the lesson videos', () => {
  it('shows the lecture and situation chips and asks for a private link', async () => {
    const api = pageApi();
    renderApp(api, PAGE);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Xem như học viên' }));
    const frame = await screen.findByTestId('phone-frame');
    expect(await within(frame).findByRole('tab', { name: 'Bài giảng' })).toBeInTheDocument();
    expect(within(frame).getByRole('tab', { name: 'Tình huống' })).toBeInTheDocument();
    await waitFor(() => expect(api.getFileUrl).toHaveBeenCalledWith('lesson-videos', 'a/b/c/v1.mp4'));
    fireEvent.click(within(frame).getByRole('tab', { name: 'Tình huống' }));
    expect(within(frame).getByRole('button', { name: /Phần 1 · Gặp tổ trưởng/ })).toBeInTheDocument();
  });
});
