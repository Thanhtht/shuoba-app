import { describe, expect, it, vi } from 'vitest';
import { handleAnonymize, type AnonymizeDeps, type TargetAccount } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };
const minh: TargetAccount = { id: 'minh', center_id: 'cA', role: 'learner', status: 'active', must_set_password: false, device_limit: 1, username: 'minh.tran' };

function makeDeps(target: TargetAccount | null = minh, caller: AccountRecord | null = teacher) {
  return {
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    findTarget: vi.fn(async () => target),
    anonymize: vi.fn(async () => 'deleted-ab12cd34'),
  } satisfies AnonymizeDeps;
}

const call = (body: unknown, deps: AnonymizeDeps) =>
  handleAnonymize(
    new Request('http://x/admin-anonymize-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify(body),
    }),
    deps,
  );

describe('admin-anonymize-account', () => {
  it('E01-REQ-35: anonymizes when the username is confirmed (case does not matter)', async () => {
    const deps = makeDeps();
    const res = await call({ account_id: 'minh', confirm_username: 'Minh.Tran' }, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, anonymous_label: 'deleted-ab12cd34' });
    expect(deps.anonymize).toHaveBeenCalledWith('minh', 'ha');
  });

  it('refuses a wrong confirmation without touching the account', async () => {
    const deps = makeDeps();
    const res = await call({ account_id: 'minh', confirm_username: 'someone' }, deps);
    expect((await res.json()).code).toBe('CONFIRMATION_MISMATCH');
    expect(deps.anonymize).not.toHaveBeenCalled();
  });

  it('refuses a learner caller, another center, an admin target and the caller themselves', async () => {
    const body = { account_id: 'minh', confirm_username: 'minh.tran' };
    expect((await call(body, makeDeps(minh, { ...teacher, role: 'learner' }))).status).toBe(403);
    expect((await call(body, makeDeps({ ...minh, center_id: 'cB' }))).status).toBe(404);
    expect((await call(body, makeDeps({ ...minh, role: 'admin' }))).status).toBe(403);
    expect((await call(body, makeDeps({ ...minh, id: 'ha' }))).status).toBe(403);
  });

  it('answers 400 when the body is incomplete', async () => {
    expect((await call({ account_id: 'minh' }, makeDeps())).status).toBe(400);
  });
});
