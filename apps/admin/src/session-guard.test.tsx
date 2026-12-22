import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, renderApp, teacher } from './test-utils.tsx';

describe('first login (BR-04)', () => {
  it('sends an account that must set a password to the password screen and nowhere else', async () => {
    const api = makeApi({ restoreSession: vitest.fn().mockResolvedValue({ ...teacher, must_set_password: true }) });
    renderApp(api, '/learners');
    expect(await screen.findByText('Đây là lần đăng nhập đầu tiên. Hãy đặt mật khẩu riêng của bạn để tiếp tục.')).toBeInTheDocument();
    expect(api.listLearners).not.toHaveBeenCalled();
  });

  it('lets an account with its own password use the website', async () => {
    renderApp(makeApi(), '/learners');
    expect(await screen.findByRole('heading', { name: 'Danh sách học viên' })).toBeInTheDocument();
  });
});

describe('ended session (E01-REQ-45)', () => {
  afterEach(() => vitest.useRealTimers());

  it('sends the account to the login page when the server ended its session', async () => {
    vitest.useFakeTimers({ shouldAdvanceTime: true });
    const api = makeApi({ verifySession: vitest.fn().mockRejectedValue(new ApiError('SESSION_ENDED')) });
    renderApp(api, '/');
    await screen.findByRole('heading', { name: 'Lớp' });
    await act(async () => {
      await vitest.advanceTimersByTimeAsync(31_000);
    });
    expect(await screen.findByText('Phiên đăng nhập đã hết hạn.')).toBeInTheDocument();
  });
});
