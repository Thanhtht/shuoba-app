import { describe, expect, it, vi } from 'vitest';
import { handleAuthLogin, type AuthLoginDeps } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const learner: AccountRecord = {
  id: 'lan-id',
  center_id: 'c1',
  role: 'learner',
  status: 'active',
  must_set_password: true,
  device_limit: 1,
};
const admin: AccountRecord = { ...learner, id: 'ha-id', role: 'admin', must_set_password: false };
const session = { access_token: 'at', refresh_token: 'rt', expires_at: 1234 };

function makeDeps(overrides: Partial<AuthLoginDeps> = {}) {
  const accounts: Record<string, AccountRecord> = {
    'lan.nguyen': learner,
    '+84912345678': learner,
    'co.ha': admin,
  };
  const deps = {
    findAccountByUsername: vi.fn(async (u: string) => accounts[u] ?? null),
    findAccountByPhone: vi.fn(async (p: string) => accounts[p] ?? null),
    signIn: vi.fn(async (_email: string, password: string) => (password === 'Pass1234' ? session : null)),
    endSession: vi.fn(async () => {}),
    lockoutSecondsLeft: vi.fn(async () => 0),
    recordAttempt: vi.fn(async () => {}),
    endOldestSessions: vi.fn(async () => {}),
    ...overrides,
  } satisfies AuthLoginDeps;
  return deps;
}

function call(body: unknown, deps: AuthLoginDeps, method = 'POST') {
  return handleAuthLogin(
    new Request('http://x/auth-login', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: method === 'POST' ? JSON.stringify(body) : undefined,
    }),
    deps,
  );
}

describe('auth-login', () => {
  it.each(['0912 345 678', '0912.345.678', '+84 912 345 678'])('E01-REQ-05: signs in by phone typed as %s', async (identifier) => {
    const deps = makeDeps();
    const res = await call({ identifier, password: 'Pass1234', app: 'learner' }, deps);
    expect(res.status).toBe(200);
  });

  it('E01-REQ-05: signs in by phone number, normalizing 0... to +84...', async () => {
    const deps = makeDeps();
    const res = await call({ identifier: '0912345678', password: 'Pass1234', app: 'learner' }, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      access_token: 'at',
      refresh_token: 'rt',
      expires_at: 1234,
      must_set_password: true,
    });
    expect(deps.findAccountByPhone).toHaveBeenCalledWith('+84912345678');
    expect(deps.signIn).toHaveBeenCalledWith('lan-id@login.shuoba.invalid', 'Pass1234');
  });

  it('signs in by username, ignoring case and spaces', async () => {
    const deps = makeDeps();
    const res = await call({ identifier: ' Lan.Nguyen ', password: 'Pass1234', app: 'learner' }, deps);
    expect(res.status).toBe(200);
    expect(deps.findAccountByUsername).toHaveBeenCalledWith('lan.nguyen');
  });

  it('E01-REQ-06: wrong password and unknown username give the same error', async () => {
    const wrong = await call({ identifier: 'lan.nguyen', password: 'nope', app: 'learner' }, makeDeps());
    const unknown = await call({ identifier: 'nobody', password: 'Pass1234', app: 'learner' }, makeDeps());
    const badPhone = await call({ identifier: '0123', password: 'Pass1234', app: 'learner' }, makeDeps());
    for (const res of [wrong, unknown, badPhone]) {
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ code: 'INVALID_CREDENTIALS', message: 'Sai tên đăng nhập hoặc mật khẩu' });
    }
  });

  it('E01-REQ-21: a learner on the admin site gets WRONG_APP and the new session ends', async () => {
    const deps = makeDeps();
    const res = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'admin' }, deps);
    expect(res.status).toBe(403);
    expect((await res.json()).code).toBe('WRONG_APP');
    expect(deps.endSession).toHaveBeenCalledWith('at');
  });

  it('INV-3: an admin in the learner app gets WRONG_APP', async () => {
    const res = await call({ identifier: 'co.ha', password: 'Pass1234', app: 'learner' }, makeDeps());
    expect((await res.json()).code).toBe('WRONG_APP');
  });

  it('lets an admin into the admin site', async () => {
    const res = await call({ identifier: 'co.ha', password: 'Pass1234', app: 'admin' }, makeDeps());
    expect(res.status).toBe(200);
    expect((await res.json()).must_set_password).toBe(false);
  });

  it('AD-25: WRONG_APP is not returned when the password is wrong', async () => {
    const res = await call({ identifier: 'lan.nguyen', password: 'nope', app: 'admin' }, makeDeps());
    expect((await res.json()).code).toBe('INVALID_CREDENTIALS');
  });

  it('returns ACCOUNT_LOCKED only after the password matched, and ends the session', async () => {
    const lockedAccount: AccountRecord = { ...learner, status: 'locked' };
    const deps = makeDeps({ findAccountByUsername: vi.fn(async () => lockedAccount) });
    const ok = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
    expect((await ok.json()).code).toBe('ACCOUNT_LOCKED');
    expect(deps.endSession).toHaveBeenCalledWith('at');
    const bad = await call({ identifier: 'lan.nguyen', password: 'nope', app: 'learner' }, deps);
    expect((await bad.json()).code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects bad requests', async () => {
    for (const body of [{}, { identifier: 'a', password: 'b' }, { identifier: 'a', password: 'b', app: 'x' }, null]) {
      const res = await call(body, makeDeps());
      expect(res.status).toBe(400);
    }
  });

  it('answers CORS preflight and refuses GET', async () => {
    expect((await call(null, makeDeps(), 'OPTIONS')).status).toBe(204);
    expect((await call(null, makeDeps(), 'GET')).status).toBe(400);
  });

  it('returns INTERNAL_ERROR without details when a dependency throws', async () => {
    const deps = makeDeps({
      signIn: vi.fn(async () => {
        throw new Error('db down');
      }),
    });
    const res = await call({ identifier: 'lan.nguyen', password: 'x', app: 'learner' }, deps);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('db down');
  });

  describe('E01-REQ-10: one phone at a time (INV-1)', () => {
    it('ends the oldest sessions above the device limit after a learner signs in', async () => {
      const deps = makeDeps();
      const res = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
      expect(res.status).toBe(200);
      expect(deps.endOldestSessions).toHaveBeenCalledWith('lan-id', 1);
    });

    it('uses the account device limit', async () => {
      const two: AccountRecord = { ...learner, device_limit: 2 };
      const deps = makeDeps({ findAccountByUsername: vi.fn(async () => two) });
      await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
      expect(deps.endOldestSessions).toHaveBeenCalledWith('lan-id', 2);
    });

    it('does not apply a device limit to admins', async () => {
      const deps = makeDeps();
      await call({ identifier: 'co.ha', password: 'Pass1234', app: 'admin' }, deps);
      expect(deps.endOldestSessions).not.toHaveBeenCalled();
    });

    it('does not end other sessions when the password is wrong', async () => {
      const deps = makeDeps();
      await call({ identifier: 'lan.nguyen', password: 'nope', app: 'learner' }, deps);
      expect(deps.endOldestSessions).not.toHaveBeenCalled();
    });
  });

  describe('E01-REQ-07: temporary lockout', () => {
    // A tiny in-memory stand-in for the database rule, driven by a fake clock (see pgTAP for the real SQL).
    function lockoutDeps(now: () => number) {
      const failures: number[] = [];
      return makeDeps({
        lockoutSecondsLeft: vi.fn(async () => {
          const last10 = failures.slice(-10);
          if (last10.length < 10 || last10[9]! - last10[0]! > 15 * 60_000) return 0;
          return Math.max(Math.ceil((last10[9]! + 15 * 60_000 - now()) / 1000), 0);
        }),
        recordAttempt: vi.fn(async (_id: string, ok: boolean) => {
          if (ok) failures.length = 0;
          else failures.push(now());
        }),
      });
    }

    it('refuses with the seconds left after 10 wrong passwords, and accepts after 15 minutes', async () => {
      let clock = 0;
      const deps = lockoutDeps(() => clock);
      for (let i = 0; i < 10; i += 1) {
        clock += 10_000;
        const res = await call({ identifier: 'lan.nguyen', password: 'nope', app: 'learner' }, deps);
        expect((await res.json()).code).toBe('INVALID_CREDENTIALS');
      }
      clock += 60_000;
      const refused = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
      const body = await refused.json();
      expect(refused.status).toBe(429);
      expect(body.code).toBe('LOCKED_OUT');
      expect(body.retry_after_seconds).toBe(840);
      expect(deps.recordAttempt).toHaveBeenCalledTimes(10);

      clock += 14 * 60_000 + 1000;
      const ok = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
      expect(ok.status).toBe(200);
    });

    it('does not lock after 9 wrong passwords', async () => {
      let clock = 0;
      const deps = lockoutDeps(() => clock);
      for (let i = 0; i < 9; i += 1) {
        clock += 1000;
        await call({ identifier: 'lan.nguyen', password: 'nope', app: 'learner' }, deps);
      }
      const ok = await call({ identifier: 'lan.nguyen', password: 'Pass1234', app: 'learner' }, deps);
      expect(ok.status).toBe(200);
    });

    it('checks the lockout before looking for the account or the password', async () => {
      const deps = makeDeps({ lockoutSecondsLeft: vi.fn(async () => 120) });
      const res = await call({ identifier: '0912345678', password: 'Pass1234', app: 'learner' }, deps);
      expect(res.status).toBe(429);
      expect(deps.lockoutSecondsLeft).toHaveBeenCalledWith('+84912345678');
      expect(deps.signIn).not.toHaveBeenCalled();
      expect(deps.recordAttempt).not.toHaveBeenCalled();
    });

    it('counts failures of unknown usernames too', async () => {
      const deps = makeDeps();
      await call({ identifier: 'Nobody', password: 'x', app: 'learner' }, deps);
      expect(deps.recordAttempt).toHaveBeenCalledWith('nobody', false);
    });
  });
});
