import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, renderApp } from './test-utils.tsx';

async function open(api = makeApi()) {
  renderApp(api, '/password');
  const user = userEvent.setup();
  await screen.findByRole('heading', { name: 'Đổi mật khẩu' });
  return { api, user };
}

describe('admin change password', () => {
  it('changes the password and shows a confirmation', async () => {
    const { api, user } = await open();
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'Xk7mP2qR');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'my-own-pass');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'my-own-pass');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    await waitFor(() => expect(api.changePassword).toHaveBeenCalledWith('Xk7mP2qR', 'my-own-pass'));
    expect(await screen.findByRole('status')).toHaveTextContent('Đã đổi mật khẩu.');
  });

  it('does not call the backend when the two new passwords differ', async () => {
    const { api, user } = await open();
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'Xk7mP2qR');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'my-own-pass');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'other-pass1');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Hai mật khẩu mới chưa giống nhau.');
    expect(api.changePassword).not.toHaveBeenCalled();
  });

  it('shows the server message when the current password is wrong', async () => {
    const changePassword = vitest.fn().mockRejectedValue(new ApiError('INVALID_CREDENTIALS'));
    const { user } = await open(makeApi({ changePassword }));
    await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'wrong-one');
    await user.type(screen.getByLabelText('Mật khẩu mới'), 'my-own-pass');
    await user.type(screen.getByLabelText('Nhập lại mật khẩu mới'), 'my-own-pass');
    await user.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Sai tên đăng nhập hoặc mật khẩu');
  });
});
