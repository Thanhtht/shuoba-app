import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, makeCourse, renderApp } from './test-utils.tsx';

const signedIn = () => vitest.fn().mockResolvedValue(lan);

describe('S03 course list (E01-REQ-13, E01-REQ-14)', () => {
  it('shows the course name, Lớp and access end date (E01-REQ-13)', async () => {
    const api = makeApi({ restoreSession: signedIn() });
    renderApp(api, '/');
    const card = await screen.findByRole('listitem', { name: 'Tiếng Trung nhà máy' });
    expect(within(card).getByText('Lớp K1', { exact: false })).toBeInTheDocument();
    expect(within(card).getByText('Học đến 30/06/2027')).toBeInTheDocument();
    expect(api.getMyCourses).toHaveBeenCalledTimes(1);
  });

  it('shows the no-enrollment message (E01-REQ-14)', async () => {
    const api = makeApi({ restoreSession: signedIn(), getMyCourses: vitest.fn().mockResolvedValue([]) });
    renderApp(api, '/');
    expect(await screen.findByText('Bạn chưa có khoá học nào. Hãy liên hệ giáo viên.')).toBeInTheDocument();
  });

  it('shows an expired course greyed with "Hết hạn" and its end date', async () => {
    const expired = makeCourse({ is_expired: true, days_left: 0, access_end_date: '2026-11-30' });
    const api = makeApi({ restoreSession: signedIn(), getMyCourses: vitest.fn().mockResolvedValue([expired]) });
    renderApp(api, '/');
    const card = await screen.findByRole('listitem', { name: 'Tiếng Trung nhà máy' });
    expect(within(card).getByText('Hết hạn')).toBeInTheDocument();
    expect(within(card).getByText('Đã hết hạn 30/11/2026')).toBeInTheDocument();
  });

  it('offers a retry when the courses cannot be loaded', async () => {
    const getMyCourses = vitest
      .fn()
      .mockRejectedValueOnce(new ApiError('INTERNAL_ERROR'))
      .mockResolvedValue([makeCourse()]);
    renderApp(makeApi({ restoreSession: signedIn(), getMyCourses }), '/');
    const user = userEvent.setup();
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được khoá học. Hãy thử lại.');
    await user.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByRole('listitem', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('logs out and returns to S01', async () => {
    const api = makeApi({ restoreSession: signedIn() });
    renderApp(api, '/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(api.logout).toHaveBeenCalled();
  });
});
