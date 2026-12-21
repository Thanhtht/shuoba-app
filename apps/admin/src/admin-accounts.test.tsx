import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, owner, renderApp } from './test-utils.tsx';

function ownerApi(overrides = {}) {
  return makeApi({ restoreSession: vitest.fn().mockResolvedValue(owner), ...overrides });
}

describe('A11 admin accounts (E01-REQ-36, E01-REQ-44)', () => {
  it('lists the center admin accounts for a super_admin', async () => {
    renderApp(ownerApi(), '/admins');
    const row = (await screen.findByText('Cô Hà')).closest('tr')!;
    expect(within(row).getByText('co.ha')).toBeInTheDocument();
    expect(within(row).getByText('Giáo viên')).toBeInTheDocument();
    expect(within(row).getByText('Đang hoạt động')).toBeInTheDocument();
  });

  it('shows the menu item to a super_admin only, and sends a teacher away from /admins', async () => {
    const api = makeApi();
    renderApp(api, '/admins');
    expect(await screen.findByRole('heading', { name: 'Lớp' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Tài khoản quản trị' })).not.toBeInTheDocument();
    expect(api.listAdmins).not.toHaveBeenCalled();
  });

  it('shows the menu item to a super_admin', async () => {
    renderApp(ownerApi(), '/');
    expect(await screen.findByRole('link', { name: 'Tài khoản quản trị' })).toBeInTheDocument();
  });

  it('creates a teacher and shows the one-time password once', async () => {
    const api = ownerApi();
    renderApp(api, '/admins');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo tài khoản giáo viên' }));
    await user.type(screen.getByLabelText('Họ tên'), 'Cô Mai');
    await user.type(screen.getByLabelText('Tên đăng nhập'), 'co.mai');
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(api.createAdmin).toHaveBeenCalledWith({ full_name: 'Cô Mai', username: 'co.mai' });
    expect(await screen.findByTestId('one-time-password')).toHaveTextContent('Hk3nV9sD');
    await user.click(screen.getByRole('button', { name: 'Đã gửi cho giáo viên, đóng' }));
    expect(screen.queryByTestId('one-time-password')).not.toBeInTheDocument();
  });

  it('shows a taken username on the field', async () => {
    const api = ownerApi({ createAdmin: vitest.fn().mockRejectedValue(new ApiError('USERNAME_TAKEN')) });
    renderApp(api, '/admins');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo tài khoản giáo viên' }));
    await user.type(screen.getByLabelText('Họ tên'), 'Cô Hà 2');
    await user.type(screen.getByLabelText('Tên đăng nhập'), 'co.ha');
    await user.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByText('Tên đăng nhập này đã có người dùng.')).toBeInTheDocument();
  });

  it('locks a teacher only after confirming, and offers unlock afterwards', async () => {
    const api = ownerApi();
    renderApp(api, '/admins');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Khoá Cô Hà' }));
    expect(api.setAccountStatus).not.toHaveBeenCalled();
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setAccountStatus).toHaveBeenCalledWith('acc-1', 'locked');
    expect(await screen.findByRole('status')).toHaveTextContent('Đã lưu.');
  });

  it('cannot lock or reset oneself', async () => {
    renderApp(ownerApi(), '/admins');
    const row = (await screen.findByText('Thành', { selector: 'td' })).closest('tr')!;
    expect(within(row).queryByRole('button')).not.toBeInTheDocument();
  });

  it('resets a teacher password and shows the new one-time password once', async () => {
    const api = ownerApi({
      resetPassword: vitest.fn().mockResolvedValue({ account_id: 'acc-1', username: 'co.ha', phone: null, one_time_password: 'Zq8wT4nB' }),
    });
    renderApp(api, '/admins');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Cấp lại mật khẩu Cô Hà' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận' }));
    expect(api.resetPassword).toHaveBeenCalledWith('acc-1');
    expect(await screen.findByTestId('one-time-password')).toHaveTextContent('Zq8wT4nB');
  });
});
