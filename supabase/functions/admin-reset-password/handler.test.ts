import { describe, expect, it, vi } from 'vitest';
import { handleResetPassword, type ResetPasswordDeps, type TargetAccount } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };
const superAdmin: AccountRecord = { ...teacher, id: 'sa', role: 'super_admin' };
const lan: TargetAccount = { id: 'lan', center_id: 'cA', role: 'learner', status: 'active', must_set_password: false, device_limit: 1, username: 'lan.nguyen', phone: '+84912345678' };
const otherAdmin: TargetAccount = { ...lan, id: 'ad2', role: 'admin', username: 'co.bich' };

function makeDeps(target: TargetAccount | null = lan, caller: AccountRecord | null = teacher) {
  return {
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    findTarget: vi.fn(async () => target),
    resetPassword: vi.fn(async () => {}),
    generateOneTimePassword: () => 'Abcd2345',
  } satisfies ResetPasswordDeps;
}

const call = (body: unknown, deps: ResetPasswordDeps, token: string | null = 'tok') =>
  handleResetPassword(
    new Request('http://x/admin-reset-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
    deps,
  );

describe('admin-reset-password', () => {
  it('E01-REQ-32: issues a one-time password once and logs the actor', async () => {
    const deps = makeDeps();
    const res = await call({ account_id: 'lan' }, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ username: 'lan.nguyen', phone: '+84912345678', one_time_password: 'Abcd2345' });
    expect(deps.resetPassword).toHaveBeenCalledWith('lan', 'ha', 'Abcd2345');
  });

  it('refuses a learner caller and a missing token', async () => {
    expect((await call({ account_id: 'lan' }, makeDeps(lan, { ...teacher, role: 'learner' }))).status).toBe(403);
    expect((await call({ account_id: 'lan' }, makeDeps(), null)).status).toBe(403);
  });

  it('AD-17: another center looks like a missing account', async () => {
    const res = await call({ account_id: 'lan' }, makeDeps({ ...lan, center_id: 'cB' }));
    expect((await res.json()).code).toBe('NOT_FOUND');
  });

  it('AD-19: only a super_admin resets an admin account (E01-REQ-44)', async () => {
    const refused = await call({ account_id: 'ad2' }, makeDeps(otherAdmin));
    expect((await refused.json()).code).toBe('FORBIDDEN');
    const deps = makeDeps(otherAdmin, superAdmin);
    expect((await call({ account_id: 'ad2' }, deps)).status).toBe(200);
    expect(deps.resetPassword).toHaveBeenCalled();
  });

  it('refuses a reset of the caller\'s own account and an anonymized account', async () => {
    expect((await call({ account_id: 'ha' }, makeDeps({ ...lan, id: 'ha' }))).status).toBe(403);
    expect((await call({ account_id: 'lan' }, makeDeps({ ...lan, status: 'anonymized' }))).status).toBe(404);
  });

  it('answers BAD_REQUEST without an account id', async () => {
    expect((await call({}, makeDeps())).status).toBe(400);
  });
});
