import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi as vitest } from 'vitest';
import { setTrackSink } from '@shuoba/shared';
import { ApiError } from './lib/api.ts';
import { errorMessages } from './i18n/vi.ts';
import { lan, lanFirstLogin, makeApi, renderApp } from './test-utils.tsx';

async function fillAndSubmit(identifier: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Tên đăng nhập hoặc số điện thoại'), identifier);
  await user.type(screen.getByLabelText('Mật khẩu'), password);
  await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

afterEach(() => setTrackSink(null));

describe('S01 login (E01-REQ-05, E01-REQ-06, E01-REQ-21, E01-REQ-39)', () => {
  it('sends a signed-out visitor to the login page', async () => {
    renderApp(makeApi(), '/');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(screen.getByText(/Lần đầu đăng nhập\?/)).toBeInTheDocument();
  });

  it('E01-REQ-08: "Quên mật khẩu?" tells the learner to contact the teacher', async () => {
    renderApp(makeApi(), '/login');
    const user = userEvent.setup();
    expect(screen.queryByText('Hãy liên hệ giáo viên để được cấp lại mật khẩu.')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Quên mật khẩu?' }));
    expect(screen.getByText('Hãy liên hệ giáo viên để được cấp lại mật khẩu.')).toBeInTheDocument();
  });

  it('E01-REQ-07: shows the minutes left while the identifier is paused', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('LOCKED_OUT', 840));
    renderApp(makeApi({ login }), '/login');
    await fillAndSubmit('lan.nguyen', 'Pass1234');
    expect(await screen.findByRole('alert')).toHaveTextContent('Hãy thử lại sau 14 phút.');
  });

  it('E01-REQ-07: rounds a part of a minute up', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('LOCKED_OUT', 61));
    renderApp(makeApi({ login }), '/login');
    await fillAndSubmit('lan.nguyen', 'Pass1234');
    expect(await screen.findByRole('alert')).toHaveTextContent('Hãy thử lại sau 2 phút.');
  });

  it('logs in with a phone number as typed and opens the course list (E01-REQ-13)', async () => {
    const api = makeApi();
    renderApp(api, '/login');
    await fillAndSubmit('0912345678', 'Xk7mP2qR');
    expect(api.login).toHaveBeenCalledWith('0912345678', 'Xk7mP2qR');
    expect(await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' })).toBeInTheDocument();
  });

  it('shows only S02 after a first login with the one-time password (E01-REQ-05, BR-04)', async () => {
    const api = makeApi({ login: vitest.fn().mockResolvedValue(lanFirstLogin) });
    renderApp(api, '/login');
    await fillAndSubmit('lan.nguyen', 'Xk7mP2qR');
    expect(await screen.findByRole('heading', { name: 'Tạo mật khẩu của bạn' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tiếng Trung nhà máy' })).not.toBeInTheDocument();
    expect(api.getMyCourses).not.toHaveBeenCalled();
  });

  it('keeps S02 even when the address asks for the course list (BR-04)', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue(lanFirstLogin) });
    renderApp(api, '/something-else');
    expect(await screen.findByRole('heading', { name: 'Tạo mật khẩu của bạn' })).toBeInTheDocument();
    expect(api.getMyCourses).not.toHaveBeenCalled();
  });

  it('shows the same message for a wrong password and an unknown username (E01-REQ-06)', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('INVALID_CREDENTIALS'));
    renderApp(makeApi({ login }), '/login');
    await fillAndSubmit('lan.nguyen', 'wrong-one');
    expect(await screen.findByRole('alert')).toHaveTextContent('Sai tên đăng nhập hoặc mật khẩu');
  });

  it('refuses an admin account with the WRONG_APP message and stays on S01 (INV-3)', async () => {
    const login = vitest.fn().mockRejectedValue(new ApiError('WRONG_APP'));
    renderApp(makeApi({ login }), '/login');
    await fillAndSubmit('ha.giaovien', 'secret1');
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessages.WRONG_APP);
    expect(screen.getByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
  });

  it('asks for both fields before calling the backend', async () => {
    const api = makeApi();
    renderApp(api, '/login');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Hãy nhập tên đăng nhập hoặc số điện thoại và mật khẩu.');
    expect(api.login).not.toHaveBeenCalled();
  });

  it('tracks exactly one login_succeeded with the account id only (E01-REQ-39)', async () => {
    const events: Array<{ name: string; properties: Record<string, unknown> }> = [];
    setTrackSink((name, properties) => events.push({ name, properties }));
    renderApp(makeApi(), '/login');
    await fillAndSubmit('lan.nguyen', 'secret1');
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    expect(events.filter((e) => e.name === 'login_succeeded')).toEqual([{ name: 'login_succeeded', properties: { account_id: lan.id } }]);
  });

  it('tracks nothing for a failed login', async () => {
    const sink = vitest.fn();
    setTrackSink(sink);
    renderApp(makeApi({ login: vitest.fn().mockRejectedValue(new ApiError('INVALID_CREDENTIALS')) }), '/login');
    await fillAndSubmit('lan.nguyen', 'wrong-one');
    await screen.findByRole('alert');
    expect(sink).not.toHaveBeenCalled();
  });

  it('does not track when a stored session is restored', async () => {
    const sink = vitest.fn();
    setTrackSink(sink);
    renderApp(makeApi({ restoreSession: vitest.fn().mockResolvedValue(lan) }), '/');
    await screen.findByRole('heading', { name: 'Tiếng Trung nhà máy' });
    expect(sink).not.toHaveBeenCalledWith('login_succeeded', expect.anything());
  });
});
