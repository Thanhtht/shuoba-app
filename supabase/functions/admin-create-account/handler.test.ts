import { describe, expect, it, vi } from 'vitest';
import { DuplicateAccountError, handleCreateAccount, type CohortRecord, type CreateAccountDeps } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha-id', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };
const superAdmin: AccountRecord = { ...teacher, id: 'sa-id', role: 'super_admin' };
const learnerCaller: AccountRecord = { ...teacher, id: 'l-id', role: 'learner' };
const k1: CohortRecord = { id: 'k1', center_id: 'cA', course_id: 'course1', end_date: '2027-03-31', status: 'active' };

function makeDeps(overrides: Partial<CreateAccountDeps> = {}, caller: AccountRecord | null = teacher) {
  return {
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    newId: vi.fn(() => 'new-id'),
    findCohort: vi.fn(async (id: string) => (id === 'k1' ? k1 : id === 'kB' ? { ...k1, id: 'kB', center_id: 'cB' } : null)),
    usernameExists: vi.fn(async (u: string) => u === 'lan.nguyen'),
    phoneExists: vi.fn(async (p: string) => p === '+84900000000'),
    createAccount: vi.fn(async () => {}),
    generateOneTimePassword: () => 'Abcd2345',
    ...overrides,
  } satisfies CreateAccountDeps;
}

function call(body: unknown, deps: CreateAccountDeps, token: string | null = 'tok') {
  return handleCreateAccount(
    new Request('http://x/admin-create-account', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
    deps,
  );
}

const learnerBody = { role: 'learner', full_name: 'Nguyễn Thị Lan', username: 'lan.nguyen2', phone: '0912345678', cohort_id: 'k1' };

describe('admin-create-account', () => {
  it('E01-REQ-24: creates a learner with +84 phone, enrollment on K1 and a one-time password', async () => {
    const deps = makeDeps();
    const res = await call(learnerBody, deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      account_id: 'new-id',
      username: 'lan.nguyen2',
      phone: '+84912345678',
      one_time_password: 'Abcd2345',
    });
    expect(deps.createAccount).toHaveBeenCalledWith({
      id: 'new-id',
      center_id: 'cA',
      role: 'learner',
      full_name: 'Nguyễn Thị Lan',
      username: 'lan.nguyen2',
      phone: '+84912345678',
      created_by: 'ha-id',
      cohort_id: 'k1',
      one_time_password: 'Abcd2345',
    });
  });

  it('E01-REQ-26: Lan.Nguyen is taken when lan.nguyen exists', async () => {
    const deps = makeDeps();
    const res = await call({ ...learnerBody, username: 'Lan.Nguyen' }, deps);
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe('USERNAME_TAKEN');
    expect(deps.createAccount).not.toHaveBeenCalled();
  });

  it('E01-REQ-26: "lan nguyen" is invalid', async () => {
    const res = await call({ ...learnerBody, username: 'lan nguyen' }, makeDeps());
    expect((await res.json()).code).toBe('USERNAME_INVALID');
  });

  it('E01-REQ-26: a used phone is refused, a bad phone is invalid', async () => {
    const taken = await call({ ...learnerBody, phone: '0900000000' }, makeDeps());
    expect((await taken.json()).code).toBe('PHONE_TAKEN');
    const bad = await call({ ...learnerBody, phone: '12345' }, makeDeps());
    expect((await bad.json()).code).toBe('PHONE_INVALID');
  });

  it('maps a database unique violation (race) to the same field errors', async () => {
    const phoneRace = makeDeps({ createAccount: vi.fn(async () => { throw new DuplicateAccountError('phone'); }) });
    expect((await (await call(learnerBody, phoneRace)).json()).code).toBe('PHONE_TAKEN');
    const nameRace = makeDeps({ createAccount: vi.fn(async () => { throw new DuplicateAccountError('username'); }) });
    expect((await (await call(learnerBody, nameRace)).json()).code).toBe('USERNAME_TAKEN');
  });

  it('requires a full name', async () => {
    const res = await call({ ...learnerBody, full_name: '  ' }, makeDeps());
    expect((await res.json()).code).toBe('FULL_NAME_REQUIRED');
  });

  it('BR-01: refuses callers that are missing, unknown, learners or locked', async () => {
    expect((await call(learnerBody, makeDeps(), null)).status).toBe(403);
    expect((await call(learnerBody, makeDeps(), 'other')).status).toBe(403);
    expect((await call(learnerBody, makeDeps({}, learnerCaller))).status).toBe(403);
    expect((await call(learnerBody, makeDeps({}, { ...teacher, status: 'locked' }))).status).toBe(403);
  });

  it('AD-17: another center cohort or a missing cohort is NOT_FOUND', async () => {
    expect((await (await call({ ...learnerBody, cohort_id: 'kB' }, makeDeps())).json()).code).toBe('NOT_FOUND');
    expect((await (await call({ ...learnerBody, cohort_id: 'zzz' }, makeDeps())).json()).code).toBe('NOT_FOUND');
  });

  it('refuses a hidden cohort', async () => {
    const deps = makeDeps({ findCohort: vi.fn(async () => ({ ...k1, status: 'hidden' as const })) });
    expect((await (await call(learnerBody, deps)).json()).code).toBe('NOT_FOUND');
  });

  it('requires a cohort for learners', async () => {
    const { cohort_id: _drop, ...noCohort } = learnerBody;
    expect((await call(noCohort, makeDeps())).status).toBe(400);
  });

  it('AD-19: only a super_admin creates admin accounts, with an optional phone', async () => {
    const body = { role: 'admin', full_name: 'Cô Hà', username: 'co.ha' };
    expect((await call(body, makeDeps())).status).toBe(403);
    const deps = makeDeps({}, superAdmin);
    const res = await call(body, deps);
    expect(res.status).toBe(200);
    expect((await res.json()).phone).toBeNull();
    expect(deps.createAccount).toHaveBeenCalledWith(expect.objectContaining({ role: 'admin', cohort_id: null, phone: null }));
  });

  it('uses the generated one-time password when none is injected', async () => {
    const deps = makeDeps({ generateOneTimePassword: undefined });
    const body = await (await call(learnerBody, deps)).json();
    expect(body.one_time_password).toMatch(/^[A-HJKMNP-Za-kmnp-z2-9]{8}$/);
  });

  it('does not leak error details', async () => {
    const deps = makeDeps({ createAccount: vi.fn(async () => { throw new Error('pg: relation x'); }) });
    const res = await call(learnerBody, deps);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('pg:');
  });
});
