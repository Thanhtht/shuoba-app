import { describe, expect, it, vi } from 'vitest';
import { handleSetPassword, type SetPasswordDeps } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const learner: AccountRecord = { id: 'lan-id', center_id: 'c1', role: 'learner', status: 'active', must_set_password: true, device_limit: 1 };

function makeDeps(overrides: Partial<SetPasswordDeps> = {}) {
  return {
    authenticate: vi.fn(async (t: string) => (t === 'good-token' ? learner : null)),
    verifyPassword: vi.fn(async (_e: string, p: string) => p === 'OneTime8'),
    setPassword: vi.fn(async () => {}),
    ...overrides,
  } satisfies SetPasswordDeps;
}

function call(body: unknown, deps: SetPasswordDeps, token: string | null = 'good-token') {
  return handleSetPassword(
    new Request('http://x/account-set-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
    deps,
  );
}

describe('account-set-password', () => {
  it('sets a valid new password', async () => {
    const deps = makeDeps();
    const res = await call({ current_password: 'OneTime8', new_password: 'MyOwnPass' }, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(deps.verifyPassword).toHaveBeenCalledWith('lan-id@login.shuoba.invalid', 'OneTime8');
    expect(deps.setPassword).toHaveBeenCalledWith('lan-id', 'MyOwnPass');
  });

  it('E01-REQ-09: refuses 12345 as too short', async () => {
    const deps = makeDeps();
    const res = await call({ current_password: 'OneTime8', new_password: '12345' }, deps);
    expect(res.status).toBe(422);
    expect((await res.json()).code).toBe('PASSWORD_TOO_SHORT');
    expect(deps.setPassword).not.toHaveBeenCalled();
  });

  it('E01-REQ-09: refuses the one-time password as the new one', async () => {
    const deps = makeDeps();
    const res = await call({ current_password: 'OneTime8', new_password: 'OneTime8' }, deps);
    expect((await res.json()).code).toBe('PASSWORD_SAME_AS_OLD');
    expect(deps.setPassword).not.toHaveBeenCalled();
  });

  it('refuses a wrong current password', async () => {
    const deps = makeDeps();
    const res = await call({ current_password: 'wrong-one', new_password: 'MyOwnPass' }, deps);
    expect((await res.json()).code).toBe('INVALID_CREDENTIALS');
    expect(deps.setPassword).not.toHaveBeenCalled();
  });

  it('refuses a missing, bad or locked caller', async () => {
    const body = { current_password: 'OneTime8', new_password: 'MyOwnPass' };
    expect((await call(body, makeDeps(), null)).status).toBe(403);
    expect((await call(body, makeDeps(), 'bad-token')).status).toBe(403);
    const locked = makeDeps({ authenticate: vi.fn(async () => ({ ...learner, status: 'locked' as const })) });
    expect((await call(body, locked)).status).toBe(403);
    expect(locked.setPassword).not.toHaveBeenCalled();
  });

  it('rejects a body without both passwords', async () => {
    expect((await call({ new_password: 'MyOwnPass' }, makeDeps())).status).toBe(400);
  });

  it('does not leak error details', async () => {
    const deps = makeDeps({
      setPassword: vi.fn(async () => {
        throw new Error('secret db detail');
      }),
    });
    const res = await call({ current_password: 'OneTime8', new_password: 'MyOwnPass' }, deps);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('secret');
  });
});
