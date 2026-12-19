import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ACCOUNT_COLUMNS, ApiError, createSupabaseApi } from './lib/api.ts';

function httpError(status: number, body: unknown) {
  return new FunctionsHttpError(new Response(JSON.stringify(body), { status }));
}

function makeClient(options: {
  invoke?: ReturnType<typeof vitest.fn>;
  role?: string;
  status?: string;
  mustSetPassword?: boolean;
  rpc?: ReturnType<typeof vitest.fn>;
}) {
  const select = vitest.fn();
  const single = vitest.fn().mockResolvedValue({
    data: {
      id: 'u1',
      role: options.role ?? 'learner',
      status: options.status ?? 'active',
      full_name: 'Nguyễn Thị Lan',
      must_set_password: options.mustSetPassword ?? false,
    },
    error: null,
  });
  select.mockReturnValue({ eq: vitest.fn().mockReturnValue({ single }) });
  const client = {
    functions: { invoke: options.invoke ?? vitest.fn() },
    auth: {
      setSession: vitest.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
      signOut: vitest.fn().mockResolvedValue({ error: null }),
      getSession: vitest.fn().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }),
    },
    from: vitest.fn().mockReturnValue({ select }),
    rpc: options.rpc ?? vitest.fn(),
  };
  return { client, select, api: createSupabaseApi(client as unknown as SupabaseClient) };
}

const tokens = { data: { access_token: 'a', refresh_token: 'r', must_set_password: true }, error: null };

describe('createSupabaseApi.login', () => {
  it('calls auth-login with app "learner" and returns the account with must_set_password', async () => {
    const invoke = vitest.fn().mockResolvedValue(tokens);
    const { client, api } = makeClient({ invoke, mustSetPassword: true });
    const account = await api.login('0912345678', 'Xk7mP2qR');
    expect(invoke).toHaveBeenCalledWith('auth-login', { body: { identifier: '0912345678', password: 'Xk7mP2qR', app: 'learner' } });
    expect(client.auth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(account).toEqual({ id: 'u1', full_name: 'Nguyễn Thị Lan', must_set_password: true });
  });

  it('turns WRONG_APP and INVALID_CREDENTIALS from the function into ApiErrors (E01-REQ-06, INV-3)', async () => {
    for (const code of ['WRONG_APP', 'INVALID_CREDENTIALS']) {
      const invoke = vitest.fn().mockResolvedValue({ data: null, error: httpError(403, { code, message: 'x' }) });
      const { client, api } = makeClient({ invoke });
      await expect(api.login('a', 'b')).rejects.toMatchObject({ code });
      expect(client.auth.setSession).not.toHaveBeenCalled();
    }
  });

  it('maps a network failure to NETWORK', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: null, error: new Error('offline') });
    await expect(makeClient({ invoke }).api.login('a', 'b')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('signs out and refuses when the signed-in account is not a learner (INV-3)', async () => {
    const invoke = vitest.fn().mockResolvedValue(tokens);
    const { client, api } = makeClient({ invoke, role: 'admin' });
    await expect(api.login('ha', 'secret1')).rejects.toMatchObject({ code: 'WRONG_APP' });
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('never selects a password or hash column from accounts (BR-05)', async () => {
    const invoke = vitest.fn().mockResolvedValue(tokens);
    const { select, api } = makeClient({ invoke });
    await api.login('a', 'b');
    expect(select).toHaveBeenCalledWith(ACCOUNT_COLUMNS);
    expect(ACCOUNT_COLUMNS.replace('must_set_password', '')).not.toMatch(/password|hash/i);
  });
});

describe('createSupabaseApi.restoreSession', () => {
  it('returns the stored learner and signs out a non-learner', async () => {
    expect(await makeClient({}).api.restoreSession()).toMatchObject({ id: 'u1' });
    const admin = makeClient({ role: 'super_admin' });
    expect(await admin.api.restoreSession()).toBeNull();
    expect(admin.client.auth.signOut).toHaveBeenCalled();
  });
});

describe('createSupabaseApi.setPassword', () => {
  it('calls account-set-password with both passwords', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: { ok: true }, error: null });
    await makeClient({ invoke }).api.setPassword('old-one', 'new-one-1');
    expect(invoke).toHaveBeenCalledWith('account-set-password', { body: { current_password: 'old-one', new_password: 'new-one-1' } });
  });

  it('maps PASSWORD_TOO_SHORT and PASSWORD_SAME_AS_OLD (E01-REQ-09)', async () => {
    for (const code of ['PASSWORD_TOO_SHORT', 'PASSWORD_SAME_AS_OLD']) {
      const invoke = vitest.fn().mockResolvedValue({ data: null, error: httpError(400, { code, message: 'x' }) });
      await expect(makeClient({ invoke }).api.setPassword('a', 'b')).rejects.toMatchObject({ code });
    }
  });
});

describe('createSupabaseApi.getMyCourses', () => {
  it('reads courses through the get_my_courses() function, not a table (BR-06)', async () => {
    const rows = [{ enrollment_id: 'e1', course_name: 'Tiếng Trung nhà máy' }];
    const rpc = vitest.fn().mockResolvedValue({ data: rows, error: null });
    const { client, api } = makeClient({ rpc });
    expect(await api.getMyCourses()).toEqual(rows);
    expect(rpc).toHaveBeenCalledWith('get_my_courses');
    expect(client.from).not.toHaveBeenCalled();
  });

  it('returns an empty list for a learner without enrollment', async () => {
    const rpc = vitest.fn().mockResolvedValue({ data: [], error: null });
    expect(await makeClient({ rpc }).api.getMyCourses()).toEqual([]);
  });

  it('maps a failure to an ApiError', async () => {
    const rpc = vitest.fn().mockResolvedValue({ data: null, error: { message: 'boom' } });
    await expect(makeClient({ rpc }).api.getMyCourses()).rejects.toBeInstanceOf(ApiError);
    const ended = vitest.fn().mockResolvedValue({ data: null, error: { message: 'SESSION_ENDED' } });
    await expect(makeClient({ rpc: ended }).api.getMyCourses()).rejects.toMatchObject({ code: 'SESSION_ENDED' });
  });
});
