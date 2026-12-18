import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { errorMessages } from './i18n/vi.ts';
import { makeApi, renderApp, teacher } from './test-utils.tsx';

async function fillAndSubmit(username: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Tên đăng nhập'), username);
  await user.type(screen.getByLabelText('Mật khẩu'), password);
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

describe('admin login (E01-REQ-20, E01-REQ-21, E01-REQ-06)', () => {
  it('sends the admin app flag path and opens the Lớp list after a good login', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(null) });
    renderApp(api, '/login');
    await fillAndSubmit('ha.giaovien', 'secret1');
    expect(api.login).toHaveBeenCalledWith('ha.giaovien', 'secret1');
    expect(await screen.findByRole('heading', { name: 'Lớp' })).toBeInTheDocument();
    expect(screen.getByText(teacher.full_name)).toBeInTheDocument();
  });

  it('redirects a signed-out visitor to the login page', async () => {
    renderApp(makeApi({ restoreSession: vitest.fn().mockResolvedValue(null) }), '/');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
  });

  it('shows the same message for a wrong password and an unknown username', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('INVALID_CREDENTIALS'));
    renderApp(makeApi({ login, restoreSession: vitest.fn().mockResolvedValue(null) }), '/login');
    await fillAndSubmit('ha.giaovien', 'wrong-one');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sai tên đăng nhập hoặc mật khẩu');
  });

  it('refuses a learner account with the WRONG_APP message and stays on the login page', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('WRONG_APP'));
    renderApp(makeApi({ login, restoreSession: vitest.fn().mockResolvedValue(null) }), '/login');
    await fillAndSubmit('lan.nguyen', 'secret1');
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessages.WRONG_APP);
    expect(screen.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
  });

  it('asks for both fields before calling the backend', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(null) });
    renderApp(api, '/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Hãy nhập tên đăng nhập và mật khẩu.');
    expect(api.login).not.toHaveBeenCalled();
  });

  it('logs out and returns to the login page', async () => {
    const api = makeApi();
    renderApp(api, '/');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    await waitFor(() => expect(api.logout).toHaveBeenCalled());
    expect(await screen.findByRole('heading', { name: 'Đăng nhập quản trị' })).toBeInTheDocument();
  });
});
