import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lanFirstLogin, makeApi, renderApp } from './test-utils.tsx';

async function toS02(overrides = {}) {
  const api = makeApi({ login: vitest.fn().mockResolvedValue(lanFirstLogin), ...overrides });
  renderApp(api, '/login');
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Tên đăng nhập hoặc số điện thoại'), '0912345678');
  await user.type(screen.getByLabelText('Mật khẩu'), 'Xk7mP2qR');
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
  await screen.findByRole('heading', { name: 'Tạo mật khẩu của bạn' });
  return { api, user };
}

async function submitNew(user: ReturnType<typeof userEvent.setup>, next: string, confirm = next) {
  await user.type(screen.getByLabelText('Mật khẩu mới'), next);
  await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), confirm);
  await user.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
}

describe('S02 set personal password (E01-REQ-09, BR-03, BR-04)', () => {
  it('refuses a password shorter than 6 characters (PASSWORD_TOO_SHORT)', async () => {
    const { api, user } = await toS02();
    await submitNew(user, '12345');
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu phải có ít nhất 6 ký tự.');
    expect(api.setPassword).not.toHaveBeenCalled();
  });

  it('shows PASSWORD_SAME_AS_OLD when the server refuses the one-time password again', async () => {
    const setPassword = vitest.fn().mockRejectedValue(new ApiError('PASSWORD_SAME_AS_OLD'));
    const { user } = await toS02({ setPassword });
    await submitNew(user, 'Xk7mP2qR');
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu mới không được trùng mật khẩu cũ.');
  });

  it('asks for the new password twice', async () => {
    const { api, user } = await toS02();
    await submitNew(user, 'secret1', 'secret2');
    expect(await screen.findByRole('alert')).toHaveTextContent('Hai mật khẩu chưa giống nhau.');
    expect(api.setPassword).not.toHaveBeenCalled();
  });

  it('reuses the login password as the current one, then opens the course list', async () => {
    const { api, user } = await toS02();
    expect(screen.queryByLabelText('Mật khẩu giáo viên gửi')).not.toBeInTheDocument();
    await submitNew(user, 'my-own-pass');
    expect(api.setPassword).toHaveBeenCalledWith('Xk7mP2qR', 'my-own-pass');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
    // A new session is opened with the new password, because changing it can end the old session on the server.
    expect(api.login).toHaveBeenLastCalledWith('0912345678', 'my-own-pass');
  });

  it('asks for the one-time password after a page reload, when it is no longer in memory', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(lanFirstLogin) });
    renderApp(api, '/');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Mật khẩu giáo viên gửi'), 'Xk7mP2qR');
    await submitNew(user, 'my-own-pass');
    expect(api.setPassword).toHaveBeenCalledWith('Xk7mP2qR', 'my-own-pass');
    // The login name is unknown after a reload, so the learner signs in again with the new password.
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(api.logout).toHaveBeenCalled();
  });

  it('refuses a new password equal to the typed one-time password after a reload', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(lanFirstLogin) });
    renderApp(api, '/');
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Mật khẩu giáo viên gửi'), 'Xk7mP2qR');
    await submitNew(user, 'Xk7mP2qR');
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu mới không được trùng mật khẩu cũ.');
    expect(api.setPassword).not.toHaveBeenCalled();
  });
});
