import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, renderApp } from './test-utils.tsx';

async function openForm() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Thêm học viên' }));
  const dialog = screen.getByRole('dialog');
  // Wait for the cohort list inside the select.
  await within(dialog).findByRole('option', { name: /K1/ });
  return { user, dialog };
}

async function fill(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
  values: { name?: string; username?: string; phone?: string },
) {
  if (values.name) await user.type(within(dialog).getByLabelText('Họ và tên'), values.name);
  if (values.username) await user.type(within(dialog).getByLabelText('Tên đăng nhập'), values.username);
  if (values.phone) await user.type(within(dialog).getByLabelText('Số điện thoại'), values.phone);
  await user.selectOptions(within(dialog).getByLabelText('Lớp'), 'cohort-1');
}

describe('learner form (E01-REQ-24, E01-REQ-25, E01-REQ-26)', () => {
  it('creates the account and shows the one-time password once', async () => {
    const api = makeApi();
    renderApp(api);
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Nguyễn Thị Lan', username: 'lan.nguyen', phone: '0912345678' });
    expect(within(dialog).getByTestId('access-end')).toHaveTextContent('30/06/2027 (theo lớp)');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));

    expect(api.createLearner).toHaveBeenCalledWith({
      full_name: 'Nguyễn Thị Lan',
      username: 'lan.nguyen',
      phone: '+84912345678',
      cohort_id: 'cohort-1',
    });
    expect(await screen.findByTestId('one-time-password')).toHaveTextContent('Xk7mP2qR');

    // Escape does not dismiss it; only its own button does, and then the password is gone for good.
    await user.keyboard('{Escape}');
    expect(screen.getByTestId('one-time-password')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /đóng/i }));
    expect(screen.queryByTestId('one-time-password')).not.toBeInTheDocument();
    expect(screen.queryByText('Xk7mP2qR')).not.toBeInTheDocument();
  });

  it('copies the login details for Zalo', async () => {
    renderApp(makeApi());
    const { user, dialog } = await openForm();
    // user-event installs its own clipboard on setup(), so spy after it.
    const writeText = vitest.spyOn(navigator.clipboard, 'writeText');
    await fill(user, dialog, { name: 'Lan', username: 'lan.nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    await user.click(await screen.findByRole('button', { name: 'Sao chép' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Mật khẩu một lần: Xk7mP2qR'));
    expect(await screen.findByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();
  });

  it('lower-cases the username before sending it (Lan.Nguyen = lan.nguyen)', async () => {
    const api = makeApi();
    renderApp(api);
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'Lan.Nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(api.createLearner).toHaveBeenCalledWith(expect.objectContaining({ username: 'lan.nguyen' }));
  });

  it('refuses a username with a space without calling the backend (USERNAME_INVALID)', async () => {
    const api = makeApi();
    renderApp(api);
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'lan nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByText(/Tên đăng nhập gồm 3 đến 30 ký tự/)).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Tên đăng nhập')).toHaveFocus();
    expect(api.createLearner).not.toHaveBeenCalled();
  });

  it('refuses a bad phone number (PHONE_INVALID)', async () => {
    const api = makeApi();
    renderApp(api);
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'lan.nguyen', phone: '12345' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByText('Số điện thoại không hợp lệ.')).toBeInTheDocument();
    expect(api.createLearner).not.toHaveBeenCalled();
  });

  it('shows USERNAME_TAKEN under the username field and keeps the form open', async () => {
    const createLearner = vitest.fn().mockRejectedValue(new ApiError('USERNAME_TAKEN'));
    renderApp(makeApi({ createLearner }));
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'lan.nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByText('Tên đăng nhập này đã có người dùng.')).toBeInTheDocument();
    expect(screen.queryByTestId('one-time-password')).not.toBeInTheDocument();
  });

  it('shows PHONE_TAKEN under the phone field', async () => {
    const createLearner = vitest.fn().mockRejectedValue(new ApiError('PHONE_TAKEN'));
    renderApp(makeApi({ createLearner }));
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'lan.nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByText('Số điện thoại này đã có người dùng.')).toBeInTheDocument();
  });

  it('shows other failures in a box above the buttons', async () => {
    const createLearner = vitest.fn().mockRejectedValue(new ApiError('NETWORK'));
    renderApp(makeApi({ createLearner }));
    const { user, dialog } = await openForm();
    await fill(user, dialog, { name: 'Lan', username: 'lan.nguyen', phone: '0912345678' });
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Mất kết nối mạng');
  });

  it('requires a cohort', async () => {
    const api = makeApi();
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Thêm học viên' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Họ và tên'), 'Lan');
    await user.type(within(dialog).getByLabelText('Tên đăng nhập'), 'lan.nguyen');
    await user.type(within(dialog).getByLabelText('Số điện thoại'), '0912345678');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await within(dialog).findByText('Hãy chọn lớp.')).toBeInTheDocument();
    expect(api.createLearner).not.toHaveBeenCalled();
  });
});
