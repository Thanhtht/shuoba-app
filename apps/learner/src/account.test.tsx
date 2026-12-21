import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lan, makeApi, renderApp } from './test-utils.tsx';

async function openAccount(overrides = {}) {
  const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(lan), ...overrides });
  renderApp(api, '/');
  const user = userEvent.setup();
  await user.click(await screen.findByRole('link', { name: 'Tài khoản' }));
  await screen.findByRole('heading', { name: 'Tài khoản' });
  return { api, user };
}

describe('S10 Tài khoản (E01-REQ-17, E01-REQ-18, E01-REQ-19)', () => {
  it('shows full name, username and phone number', async () => {
    await openAccount();
    expect(screen.getByText('Nguyễn Thị Lan')).toBeInTheDocument();
    expect(screen.getByText('lan.nguyen')).toBeInTheDocument();
    expect(screen.getByText('+84912345678')).toBeInTheDocument();
  });

  it('E01-REQ-17: changes the password with the current one and stays signed in', async () => {
    const { api, user } = await openAccount();
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'old-pass-1');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'new-pass-2');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'new-pass-2');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByText('Đã đổi mật khẩu.')).toBeInTheDocument();
    expect(api.setPassword).toHaveBeenCalledWith('old-pass-1', 'new-pass-2');
    // The old session ends on the server, so the app signs in again with the new password.
    expect(api.login).toHaveBeenLastCalledWith('lan.nguyen', 'new-pass-2');
    expect(screen.getByRole('heading', { name: 'Tài khoản' })).toBeInTheDocument();
  });

  it('E01-REQ-17: a wrong current password is refused with the usual message', async () => {
    const setPassword = vitest.fn().mockRejectedValue(new ApiError('INVALID_CREDENTIALS'));
    const { api, user } = await openAccount({ setPassword });
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'wrong-pass');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'new-pass-2');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'new-pass-2');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sai tên đăng nhập hoặc mật khẩu');
    expect(api.login).not.toHaveBeenCalled();
  });

  it('checks the new password rules before calling the server (BR-03)', async () => {
    const { api, user } = await openAccount();
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'old-pass-1');
    await user.type(screen.getByLabelText('Mật khẩu mới'), '12345');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), '12345');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mật khẩu phải có ít nhất 6 ký tự.');
    expect(api.setPassword).not.toHaveBeenCalled();
  });

  it('E01-REQ-18: saves a new phone number and shows it', async () => {
    const { api, user } = await openAccount();
    await user.type(screen.getByLabelText('Số điện thoại mới'), '+886912345678');
    await user.click(screen.getByRole('button', { name: 'Lưu số điện thoại' }));
    expect(await screen.findByText('Đã đổi số điện thoại.')).toBeInTheDocument();
    expect(api.changePhone).toHaveBeenCalledWith('+886912345678');
    const details = screen.getByText('Số điện thoại').closest('div') as HTMLElement;
    expect(within(details).getByText('+886912345678')).toBeInTheDocument();
  });

  it('E01-REQ-19: says the number is already in use and keeps the old one', async () => {
    const changePhone = vitest.fn().mockRejectedValue(new ApiError('PHONE_TAKEN'));
    const { user } = await openAccount({ changePhone });
    await user.type(screen.getByLabelText('Số điện thoại mới'), '0933333333');
    await user.click(screen.getByRole('button', { name: 'Lưu số điện thoại' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Số điện thoại này đã có người dùng.');
    expect(screen.getByText('+84912345678')).toBeInTheDocument();
  });

  it('refuses a malformed number before calling the server', async () => {
    const { api, user } = await openAccount();
    await user.type(screen.getByLabelText('Số điện thoại mới'), '12345');
    await user.click(screen.getByRole('button', { name: 'Lưu số điện thoại' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Số điện thoại không hợp lệ.');
    expect(api.changePhone).not.toHaveBeenCalled();
  });

  it('E01-REQ-17: log out ends the session and shows S01', async () => {
    const { api, user } = await openAccount();
    await user.click(screen.getByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(api.logout).toHaveBeenCalled();
  });

  it('E01-REQ-42: an ended session while saving returns to S01 with the message', async () => {
    const changePhone = vitest.fn().mockRejectedValue(new ApiError('SESSION_ENDED'));
    const { user } = await openAccount({ changePhone });
    await user.type(screen.getByLabelText('Số điện thoại mới'), '0912345679');
    await user.click(screen.getByRole('button', { name: 'Lưu số điện thoại' }));
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Tài khoản vừa đăng nhập trên điện thoại khác.');
  });
});
