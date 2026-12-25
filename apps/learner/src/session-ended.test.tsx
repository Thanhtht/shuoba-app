import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, renderApp } from './test-utils.tsx';

const OTHER_PHONE =
  'Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn.';

describe('Session ended by a login on another phone (E01-REQ-10, E01-REQ-11, E01-REQ-42)', () => {
  it('returns to S01 with the other-phone message when a data request is refused', async () => {
    const api = makeApi({
      restoreSession: vitest.fn().mockResolvedValue(lan),
      getMyCourses: vitest.fn().mockRejectedValue(new ApiError('SESSION_ENDED')),
    });
    renderApp(api, '/');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(OTHER_PHONE);
    expect(api.forgetSession).toHaveBeenCalled();
  });

  it('shows the message when the stored session is already ended at start-up', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockRejectedValue(new ApiError('SESSION_ENDED')) });
    renderApp(api, '/');
    expect(await screen.findByRole('alert')).toHaveTextContent(OTHER_PHONE);
  });

  it('clears the message when the learner tries to sign in again', async () => {
    const login = vitest.fn().mockResolvedValue(lan);
    const api = makeApi({ restoreSession: vitest.fn().mockRejectedValue(new ApiError('SESSION_ENDED')), login });
    renderApp(api, '/');
    await screen.findByRole('alert');
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Tên đăng nhập hoặc số điện thoại'), 'lan.nguyen');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Pass1234');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
    expect(screen.queryByText(OTHER_PHONE)).not.toBeInTheDocument();
  });

  it('does not show the message for an ordinary signed-out visitor', async () => {
    renderApp(makeApi(), '/login');
    await screen.findByRole('heading', { name: 'Đăng nhập' });
    expect(screen.queryByText(OTHER_PHONE)).not.toBeInTheDocument();
  });
});

describe('Account locked by a teacher (E01-REQ-46)', () => {
  const LOCKED = 'Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên.';

  it('shows the locked message when a data request is refused as locked', async () => {
    const api = makeApi({
      restoreSession: vitest.fn().mockResolvedValue(lan),
      getMyCourses: vitest.fn().mockRejectedValue(new ApiError('ACCOUNT_LOCKED')),
    });
    renderApp(api, '/');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(LOCKED);
    expect(screen.queryByText(OTHER_PHONE)).not.toBeInTheDocument();
  });

  it('shows the locked message when signing in is refused', async () => {
    const api = makeApi({ login: vitest.fn().mockRejectedValue(new ApiError('ACCOUNT_LOCKED')) });
    renderApp(api, '/login');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Tên đăng nhập hoặc số điện thoại'), 'lan.nguyen');
    await user.type(screen.getByLabelText('Mật khẩu'), 'Pass1234');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(LOCKED);
  });
});
