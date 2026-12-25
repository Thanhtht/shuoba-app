import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, makeCourse, makeLesson, makeLessons, renderApp } from './test-utils.tsx';

const signedIn = () => vitest.fn().mockResolvedValue(lan);

describe('S04 course page (E03-REQ-01, E03-REQ-02, E03-REQ-05..11)', () => {
  it('E03-REQ-01: opens on the course page of the only course, with its progress', async () => {
    const api = makeApi({ restoreSession: signedIn() });
    renderApp(api, '/');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
    expect(await screen.findByText('Đã học 3/12 bài')).toBeInTheDocument();
    expect(api.getCourseLessons).toHaveBeenCalledWith('course-1');
  });

  it('E03-REQ-06: lists the lessons in order, each marked done, current or locked', async () => {
    renderApp(makeApi({ restoreSession: signedIn() }), '/');
    const list = await screen.findByRole('list');
    const rows = within(list).getAllByRole('button');
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveAccessibleName('Bài 1, Đã học. Bài học số 1');
    expect(rows[2]).toHaveAccessibleName('Bài 3, Đang học. Bài học số 3');
    expect(rows[3]).toHaveAccessibleName('Bài 4, Chưa mở. Bài học số 4');
  });

  it('E03-REQ-07: "Học tiếp" opens the next lesson and shows its first word', async () => {
    renderApp(makeApi({ restoreSession: signedIn() }), '/');
    const card = await screen.findByRole('region', { name: 'Học tiếp' });
    expect(within(card).getByText('請假')).toBeInTheDocument();
    expect(within(card).getByText('Học tiếp · Bài 3')).toBeInTheDocument();
    await userEvent.click(within(card).getByRole('button', { name: 'Học tiếp' }));
    expect(await screen.findByRole('tab', { name: 'Ghi chú' })).toBeInTheDocument();
  });

  it('E03-REQ-08: when every lesson is done the card says so', async () => {
    const done = [makeLesson(1, { state: 'done' }), makeLesson(2, { state: 'done' })];
    renderApp(makeApi({ restoreSession: signedIn(), getCourseLessons: vitest.fn().mockResolvedValue(done) }), '/');
    expect(await screen.findByText('Bạn đã học hết 2 bài. Ôn lại từ vựng nhé')).toBeInTheDocument();
  });

  it('E03-REQ-09: tapping a locked lesson shows the hint and opens nothing', async () => {
    const api = makeApi({ restoreSession: signedIn() });
    renderApp(api, '/');
    await userEvent.click(await screen.findByRole('button', { name: /Bài 5, Chưa mở/ }));
    expect(screen.getByText('Học xong Bài 4 để mở bài này')).toBeInTheDocument();
    expect(api.getLessonContent).not.toHaveBeenCalled();
  });

  it('E03-REQ-10: a course without lessons says so', async () => {
    renderApp(makeApi({ restoreSession: signedIn(), getCourseLessons: vitest.fn().mockResolvedValue([]) }), '/');
    expect(await screen.findByText(/Khoá học này chưa có bài nào/)).toBeInTheDocument();
  });

  it('shows the no-enrollment message (E01-REQ-14)', async () => {
    const api = makeApi({ restoreSession: signedIn(), getMyCourses: vitest.fn().mockResolvedValue([]) });
    renderApp(api, '/');
    expect(await screen.findByText('Bạn chưa có khoá học nào. Hãy liên hệ giáo viên.')).toBeInTheDocument();
  });

  it('offers a retry when the courses cannot be loaded', async () => {
    const getMyCourses = vitest.fn().mockRejectedValueOnce(new ApiError('INTERNAL_ERROR')).mockResolvedValue([makeCourse()]);
    renderApp(makeApi({ restoreSession: signedIn(), getMyCourses }), '/');
    const user = userEvent.setup();
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được khoá học. Hãy thử lại.');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('offers a retry when the lessons cannot be loaded', async () => {
    const getCourseLessons = vitest.fn().mockRejectedValueOnce(new ApiError('NETWORK')).mockResolvedValue(makeLessons());
    renderApp(makeApi({ restoreSession: signedIn(), getCourseLessons }), '/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được danh sách bài học');
    await userEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('region', { name: 'Học tiếp' })).toBeInTheDocument();
  });
});

describe('S03 course switcher (E03-REQ-02, E03-REQ-03, E03-REQ-04)', () => {
  const first = makeCourse({ enrollment_id: 'e1', course_id: 'course-1', course_name: 'Tiếng Trung nhà máy', enrolled_at: '2026-11-01T00:00:00Z' });
  const second = makeCourse({
    enrollment_id: 'e2',
    course_id: 'course-2',
    course_name: 'Tiếng Trung ký túc xá',
    cohort_name: 'KTX-03',
    access_end_date: '2027-03-15',
    lessons_done: 1,
    lessons_total: 8,
    enrolled_at: '2026-12-10T00:00:00Z',
  });
  const old = makeCourse({
    enrollment_id: 'e3',
    course_id: 'course-3',
    course_name: 'Tiếng Trung nhập môn',
    is_expired: true,
    days_left: 0,
    access_end_date: '2026-11-30',
    lessons_done: 10,
    lessons_total: 10,
    enrolled_at: '2026-12-20T00:00:00Z',
  });
  const three = () => makeApi({ restoreSession: signedIn(), getMyCourses: vitest.fn().mockResolvedValue([first, second, old]) });

  it('E03-REQ-02: without a remembered course, opens the active course enrolled in most recently', async () => {
    renderApp(three(), '/');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung ký túc xá' })).toBeInTheDocument();
  });

  it('E03-REQ-04: lists every enrollment with Lớp, end date and progress, expired ones marked', async () => {
    renderApp(three(), '/');
    await userEvent.click(await screen.findByRole('button', { name: /Đổi khoá học/ }));
    const sheet = screen.getByRole('dialog', { name: 'Khoá học của tôi' });
    expect(within(sheet).getAllByRole('button', { name: /Tiếng Trung/ })).toHaveLength(3);
    expect(within(sheet).getByText('Học đến 15/03/2027', { exact: false })).toBeInTheDocument();
    expect(within(sheet).getByText('Đã học 1/8 bài')).toBeInTheDocument();
    expect(within(sheet).getByText('Hết hạn')).toBeInTheDocument();
    expect(within(sheet).getByText('Đã hết hạn 30/11/2026', { exact: false })).toBeInTheDocument();
    expect(within(sheet).getByText('Đang xem')).toBeInTheDocument();
  });

  it('E03-REQ-03: choosing a course shows it and remembers it on this phone', async () => {
    const { unmount } = renderApp(three(), '/');
    await userEvent.click(await screen.findByRole('button', { name: /Đổi khoá học/ }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Tiếng Trung nhà máy/ }));
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    unmount();
    renderApp(three(), '/');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('AD-42: the remembered course belongs to the account, not to the phone', async () => {
    const { unmount } = renderApp(three(), '/');
    await userEvent.click(await screen.findByRole('button', { name: /Đổi khoá học/ }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Tiếng Trung nhà máy/ }));
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    unmount();
    const other = makeApi({
      restoreSession: vitest.fn().mockResolvedValue({ ...lan, id: 'acc-other' }),
      getMyCourses: vitest.fn().mockResolvedValue([first, second, old]),
    });
    renderApp(other, '/');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung ký túc xá' })).toBeInTheDocument();
  });

  it('shows no switcher arrow for one enrollment', async () => {
    renderApp(makeApi({ restoreSession: signedIn() }), '/');
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    expect(screen.queryByRole('button', { name: /Đổi khoá học/ })).not.toBeInTheDocument();
  });

  it('closes the sheet by tapping outside', async () => {
    renderApp(three(), '/');
    await userEvent.click(await screen.findByRole('button', { name: /Đổi khoá học/ }));
    await userEvent.click(screen.getByRole('dialog').parentElement!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('access dates (E01-REQ-15, E01-REQ-16, E03-REQ-11)', () => {
  const soon = (days: number) => makeCourse({ days_left: days, access_end_date: '2027-01-05' });
  const listWith = (course: ReturnType<typeof makeCourse>) =>
    makeApi({ restoreSession: signedIn(), getMyCourses: vitest.fn().mockResolvedValue([course]) });

  it('shows the yellow reminder 7 days before the end date', async () => {
    renderApp(listWith(soon(7)), '/');
    expect(await screen.findByText('Khoá học hết hạn ngày 05/01/2027. Hãy báo giáo viên nếu cần gia hạn.')).toBeInTheDocument();
  });

  it('shows the reminder on the last day too, but not 8 days before', async () => {
    const { unmount } = renderApp(listWith(soon(0)), '/');
    expect(await screen.findByText(/Khoá học hết hạn ngày/)).toBeInTheDocument();
    unmount();
    renderApp(listWith(soon(8)), '/');
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    expect(screen.queryByText(/Khoá học hết hạn ngày/)).not.toBeInTheDocument();
  });

  it('an expired course explains that it is closed and asks the server for no lessons', async () => {
    const expired = makeCourse({ is_expired: true, days_left: 0, access_end_date: '2026-11-30' });
    const api = listWith(expired);
    renderApp(api, '/');
    expect(await screen.findByText('Khoá học đã hết hạn ngày 30/11/2026. Hãy liên hệ giáo viên để gia hạn.')).toBeInTheDocument();
    expect(api.getCourseLessons).not.toHaveBeenCalled();
  });
});
