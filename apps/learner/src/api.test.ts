import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError, createSupabaseApi } from './lib/api.ts';

function httpError(status: number, body: unknown) {
  return new FunctionsHttpError(new Response(JSON.stringify(body), { status }));
}

function makeClient(options: {
  invoke?: ReturnType<typeof vitest.fn>;
  role?: string;
  status?: string;
  mustSetPassword?: boolean;
  rpc?: (name: string, args?: unknown) => Promise<unknown>;
  accountError?: string;
}) {
  const accountRow = {
    id: 'u1',
    role: options.role ?? 'learner',
    status: options.status ?? 'active',
    full_name: 'Nguyễn Thị Lan',
    username: 'lan.nguyen',
    phone: '+84912345678',
    must_set_password: options.mustSetPassword ?? false,
  };
  // `get_my_account` answers the account (or SESSION_ENDED); every other function goes to `options.rpc`.
  const rpc = vitest.fn((name: string, args?: unknown) => {
    if (name === 'get_my_account') {
      return options.accountError
        ? Promise.resolve({ data: null, error: { message: options.accountError } })
        : Promise.resolve({ data: [accountRow], error: null });
    }
    return options.rpc ? (args === undefined ? options.rpc(name) : options.rpc(name, args)) : Promise.resolve({ data: null, error: null });
  });
  const client = {
    functions: { invoke: options.invoke ?? vitest.fn() },
    auth: {
      setSession: vitest.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
      signOut: vitest.fn().mockResolvedValue({ error: null }),
      getSession: vitest.fn().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }),
    },
    from: vitest.fn(),
    rpc,
  };
  return { client, api: createSupabaseApi(client as unknown as SupabaseClient) };
}

const tokens = { data: { access_token: 'a', refresh_token: 'r', must_set_password: true }, error: null };

describe('createSupabaseApi.login', () => {
  it('calls auth-login with app "learner" and returns the account with must_set_password', async () => {
    const invoke = vitest.fn().mockResolvedValue(tokens);
    const { client, api } = makeClient({ invoke, mustSetPassword: true });
    const account = await api.login('0912345678', 'Xk7mP2qR');
    expect(invoke).toHaveBeenCalledWith('auth-login', { body: { identifier: '0912345678', password: 'Xk7mP2qR', app: 'learner' } });
    expect(client.auth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(account).toEqual({
      id: 'u1',
      full_name: 'Nguyễn Thị Lan',
      username: 'lan.nguyen',
      phone: '+84912345678',
      must_set_password: true,
    });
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

  it('reads the account through get_my_account() and never from a table (BR-05, E01-REQ-11)', async () => {
    const invoke = vitest.fn().mockResolvedValue(tokens);
    const { client, api } = makeClient({ invoke });
    await api.login('a', 'b');
    expect(client.rpc).toHaveBeenCalledWith('get_my_account');
    expect(client.from).not.toHaveBeenCalled();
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

describe('createSupabaseApi.restoreSession after the server ended the session (E01-REQ-11, E01-REQ-42)', () => {
  it('drops the stored session and throws SESSION_ENDED', async () => {
    const { client, api } = makeClient({ accountError: 'SESSION_ENDED' });
    await expect(api.restoreSession()).rejects.toMatchObject({ code: 'SESSION_ENDED' });
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('createSupabaseApi.logout (E01-REQ-17)', () => {
  it('ends this phone\'s session on the server', async () => {
    const { client, api } = makeClient({});
    await api.logout();
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('createSupabaseApi.changePhone (E01-REQ-18, E01-REQ-19)', () => {
  it('sends the number normalized to E.164', async () => {
    const rpc = vitest.fn().mockResolvedValue({ data: null, error: null });
    const { api } = makeClient({ rpc });
    expect(await api.changePhone('0912 345 678')).toBe('+84912345678');
    expect(rpc).toHaveBeenCalledWith('change_my_phone', { p_phone: '+84912345678' });
    expect(await api.changePhone('+886912345678')).toBe('+886912345678');
  });

  it('refuses a bad number without calling the server', async () => {
    const rpc = vitest.fn();
    await expect(makeClient({ rpc }).api.changePhone('12345')).rejects.toMatchObject({ code: 'PHONE_INVALID' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('maps PHONE_TAKEN and SESSION_ENDED from the database', async () => {
    for (const code of ['PHONE_TAKEN', 'SESSION_ENDED']) {
      const rpc = vitest.fn().mockResolvedValue({ data: null, error: { message: code } });
      await expect(makeClient({ rpc }).api.changePhone('0912345678')).rejects.toMatchObject({ code });
    }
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
