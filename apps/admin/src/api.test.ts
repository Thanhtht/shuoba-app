import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ACCOUNT_COLUMNS, ApiError, createSupabaseApi } from './lib/api.ts';

function httpError(status: number, body: unknown) {
  return new FunctionsHttpError(new Response(JSON.stringify(body), { status }));
}

function makeClient(options: {
  invoke: ReturnType<typeof vitest.fn>;
  role?: string;
  status?: string;
  sessionActive?: boolean;
}) {
  const select = vitest.fn();
  const single = vitest.fn().mockResolvedValue({
    data: {
      id: 'u1',
      center_id: 'c1',
      role: options.role ?? 'admin',
      status: options.status ?? 'active',
      full_name: 'Cô Hà',
      username: 'ha',
    },
    error: null,
  });
  const chain = { eq: vitest.fn().mockReturnValue({ single }) };
  select.mockReturnValue(chain);
  const client = {
    functions: { invoke: options.invoke },
    auth: {
      setSession: vitest.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }),
      signOut: vitest.fn().mockResolvedValue({ error: null }),
      getSession: vitest.fn().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }),
    },
    rpc: vitest.fn().mockResolvedValue({ data: options.sessionActive ?? true, error: null }),
    from: vitest.fn().mockReturnValue({ select }),
  };
  return { client, select };
}

describe('createSupabaseApi.login', () => {
  it('calls auth-login with app "admin" and returns the admin account', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r', must_set_password: false }, error: null });
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient);
    const account = await api.login('ha', 'secret1');
    expect(invoke).toHaveBeenCalledWith('auth-login', { body: { identifier: 'ha', password: 'secret1', app: 'admin' } });
    expect(client.auth.setSession).toHaveBeenCalledWith({ access_token: 'a', refresh_token: 'r' });
    expect(account).toMatchObject({ id: 'u1', center_id: 'c1', role: 'admin' });
  });

  it('turns WRONG_APP from the function into an ApiError (E01-REQ-21)', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: null, error: httpError(403, { code: 'WRONG_APP', message: 'x' }) });
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient);
    await expect(api.login('lan', 'secret1')).rejects.toMatchObject({ code: 'WRONG_APP' });
    expect(client.auth.setSession).not.toHaveBeenCalled();
  });

  it('signs out and refuses when the signed-in account is a learner (INV-3)', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });
    const { client } = makeClient({ invoke, role: 'learner' });
    const api = createSupabaseApi(client as unknown as SupabaseClient);
    await expect(api.login('lan', 'secret1')).rejects.toBeInstanceOf(ApiError);
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('signs out and refuses a locked admin account', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });
    const { client } = makeClient({ invoke, status: 'locked' });
    const api = createSupabaseApi(client as unknown as SupabaseClient);
    await expect(api.login('ha', 'secret1')).rejects.toMatchObject({ code: 'WRONG_APP' });
  });

  it('maps a network failure to NETWORK and INVALID_CREDENTIALS through unchanged', async () => {
    const down = vitest.fn().mockResolvedValue({ data: null, error: new Error('offline') });
    await expect(createSupabaseApi(makeClient({ invoke: down }).client as unknown as SupabaseClient).login('a', 'b')).rejects.toMatchObject({ code: 'NETWORK' });
    const bad = vitest.fn().mockResolvedValue({ data: null, error: httpError(401, { code: 'INVALID_CREDENTIALS', message: 'x' }) });
    await expect(createSupabaseApi(makeClient({ invoke: bad }).client as unknown as SupabaseClient).login('a', 'b')).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });

  it('never selects a password or hash column from accounts (BR-05)', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });
    const { client, select } = makeClient({ invoke });
    await createSupabaseApi(client as unknown as SupabaseClient).login('ha', 'secret1');
    expect(select).toHaveBeenCalledWith(ACCOUNT_COLUMNS);
    // must_set_password is only a yes/no flag, not a secret.
    expect(ACCOUNT_COLUMNS.replace('must_set_password', '')).not.toMatch(/pass|hash|secret/i);
  });
});

describe('createSupabaseApi.createLearner', () => {
  it('calls admin-create-account with role learner and maps USERNAME_TAKEN', async () => {
    const invoke = vitest.fn().mockResolvedValue({ data: null, error: httpError(409, { code: 'USERNAME_TAKEN', message: 'x' }) });
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient);
    const input = { full_name: 'Lan', username: 'lan.nguyen', phone: '+84912345678', cohort_id: 'k1' };
    await expect(api.createLearner(input)).rejects.toMatchObject({ code: 'USERNAME_TAKEN' });
    expect(invoke).toHaveBeenCalledWith('admin-create-account', { body: { role: 'learner', ...input } });
  });
});

describe('createSupabaseApi.restoreSession: 7 days idle (E01-REQ-22)', () => {
  const DAY = 24 * 60 * 60 * 1000;
  function memoryStore() {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  }
  const invoke = vitest.fn().mockResolvedValue({ data: { access_token: 'a', refresh_token: 'r' }, error: null });

  it('keeps the session when the teacher used the website 6 days ago', async () => {
    let now = 1_000_000_000_000;
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient, { now: () => now, store: memoryStore() });
    await api.login('ha', 'secret1');
    now += 6 * DAY;
    expect(await api.restoreSession()).toMatchObject({ id: 'u1' });
  });

  it('ends the session and throws SESSION_ENDED after 8 days without use', async () => {
    let now = 1_000_000_000_000;
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient, { now: () => now, store: memoryStore() });
    await api.login('ha', 'secret1');
    now += 8 * DAY;
    await expect(api.restoreSession()).rejects.toMatchObject({ code: 'SESSION_ENDED' });
    expect(client.auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' });
  });

  it('counts activity: use on day 6 keeps the session alive on day 12', async () => {
    let now = 1_000_000_000_000;
    const { client } = makeClient({ invoke });
    const api = createSupabaseApi(client as unknown as SupabaseClient, { now: () => now, store: memoryStore() });
    await api.login('ha', 'secret1');
    now += 6 * DAY;
    api.recordActivity();
    now += 6 * DAY;
    expect(await api.restoreSession()).toMatchObject({ id: 'u1' });
  });

  it('throws SESSION_ENDED when the database says the session is no longer active', async () => {
    const { client } = makeClient({ invoke, sessionActive: false });
    const api = createSupabaseApi(client as unknown as SupabaseClient, { now: () => 1, store: memoryStore() });
    await expect(api.restoreSession()).rejects.toMatchObject({ code: 'SESSION_ENDED' });
  });
});
