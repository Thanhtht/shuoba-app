// All calls of the learner app to the backend. Components see only the `LearnerApi` interface,
// so tests plug in a fake. Edge Functions go through supabase-js (`functions.invoke`); courses through the
// `get_my_courses()` SQL function, never a direct table read (BR-06 is enforced by the database).
import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { isErrorCode, type MyCourseRow } from '@shuoba/shared';
import type { ApiErrorCode } from '../i18n/vi.ts';

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly retryAfterSeconds?: number,
  ) {
    super(code);
  }
}

export interface LearnerAccount {
  id: string;
  full_name: string;
  /** BR-04: while true, only the set-password screen (S02) is reachable. */
  must_set_password: boolean;
}

export interface LearnerApi {
  /** Signs in through `auth-login` with `app: "learner"`; refuses admin accounts (INV-3). */
  login(identifier: string, password: string): Promise<LearnerAccount>;
  /** The account of the stored session, or null. */
  restoreSession(): Promise<LearnerAccount | null>;
  /** Replaces the one-time password with a personal one (BR-03, BR-04). */
  setPassword(currentPassword: string, newPassword: string): Promise<void>;
  /** One row per active enrollment, through `get_my_courses()`. */
  getMyCourses(): Promise<MyCourseRow[]>;
  logout(): Promise<void>;
}

/** Columns the app reads from its own `accounts` row. A password or hash column does not exist (BR-05). */
export const ACCOUNT_COLUMNS = 'id, role, status, full_name, must_set_password';

/** Turns a failed `functions.invoke` into an ApiError carrying the `{ code }` of the Edge Function. */
async function functionError(error: unknown): Promise<ApiError> {
  if (error instanceof FunctionsHttpError) {
    try {
      const body: unknown = await error.context.json();
      if (body && typeof body === 'object') {
        const { code, retry_after_seconds } = body as { code?: unknown; retry_after_seconds?: unknown };
        if (isErrorCode(code)) {
          return new ApiError(code, typeof retry_after_seconds === 'number' ? retry_after_seconds : undefined);
        }
      }
    } catch {
      // fall through
    }
    return new ApiError('INTERNAL_ERROR');
  }
  return new ApiError('NETWORK');
}

async function invoke<T>(client: SupabaseClient, name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.functions.invoke(name, { body });
  if (error) throw await functionError(error);
  return data as T;
}

export function createSupabaseApi(client: SupabaseClient): LearnerApi {
  /** Own account row (policy `accounts_select_self`). Returns null for anything that is not an active learner. */
  async function loadAccount(userId: string): Promise<LearnerAccount | null> {
    const { data, error } = await client.from('accounts').select(ACCOUNT_COLUMNS).eq('id', userId).single();
    if (error || !data) return null;
    const row = data as { id: string; role: string; status: string; full_name: string; must_set_password: boolean };
    if (row.role !== 'learner' || row.status !== 'active') return null;
    return { id: row.id, full_name: row.full_name, must_set_password: row.must_set_password };
  }

  return {
    async login(identifier, password) {
      const tokens = await invoke<{ access_token: string; refresh_token: string }>(client, 'auth-login', {
        identifier,
        password,
        app: 'learner',
      });
      const { data, error } = await client.auth.setSession({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      });
      if (error || !data.user) throw new ApiError('INTERNAL_ERROR');
      const account = await loadAccount(data.user.id);
      if (!account) {
        // Defence in depth: auth-login already answers WRONG_APP for admins (INV-3).
        await client.auth.signOut();
        throw new ApiError('WRONG_APP');
      }
      return account;
    },

    async restoreSession() {
      const { data } = await client.auth.getSession();
      if (!data.session) return null;
      const account = await loadAccount(data.session.user.id);
      if (!account) await client.auth.signOut();
      return account;
    },

    async setPassword(currentPassword, newPassword) {
      await invoke(client, 'account-set-password', { current_password: currentPassword, new_password: newPassword });
    },

    async getMyCourses() {
      const { data, error } = await client.rpc('get_my_courses');
      if (error) throw new ApiError(error.message === 'SESSION_ENDED' ? 'SESSION_ENDED' : 'INTERNAL_ERROR');
      return (data ?? []) as MyCourseRow[];
    },

    async logout() {
      await client.auth.signOut();
    },
  };
}
