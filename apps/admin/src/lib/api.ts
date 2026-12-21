// All calls of the admin website to the backend. Components see only the `AdminApi` interface,
// so tests plug in a fake. Edge Functions are called through supabase-js (`functions.invoke`).
import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import { isErrorCode, type CohortRow, type CourseRow, type AccountRole } from '@shuoba/shared';
import type { ApiErrorCode } from '../i18n/vi.ts';
import { browserStore, clearActive, isIdleExpired, markActive, type ActivityStore } from './idle.ts';

export class ApiError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    public readonly retryAfterSeconds?: number,
  ) {
    super(code);
  }
}

export interface AdminAccount {
  id: string;
  center_id: string;
  role: 'admin' | 'super_admin';
  full_name: string;
  username: string;
}

export interface CohortListItem {
  cohort: CohortRow;
  course_name: string;
  learner_count: number;
}

export interface NewLearnerInput {
  full_name: string;
  username: string;
  phone: string;
  cohort_id: string;
}

export interface CreatedAccount {
  account_id: string;
  username: string;
  phone: string | null;
  one_time_password: string;
}

export interface AdminApi {
  /** Signs in through `auth-login` with `app: "admin"`; refuses learner accounts (INV-3). */
  login(identifier: string, password: string): Promise<AdminAccount>;
  /**
   * The account of the stored session, or null. Throws SESSION_ENDED when the session was idle for more than
   * 7 days or the server no longer knows it (E01-REQ-22); the stored session is cleared first.
   */
  restoreSession(): Promise<AdminAccount | null>;
  /** Remembers that the teacher is using the website now (E01-REQ-22). */
  recordActivity(): void;
  logout(): Promise<void>;
  listCourses(): Promise<CourseRow[]>;
  createCourse(name: string): Promise<CourseRow>;
  listCohorts(): Promise<CohortListItem[]>;
  createCohort(input: { name: string; course_id: string; end_date: string }): Promise<CohortRow>;
  createLearner(input: NewLearnerInput): Promise<CreatedAccount>;
  /** Replaces the signed-in account's password, then signs in again because the old session ends. */
  changePassword(currentPassword: string, newPassword: string): Promise<AdminAccount>;
}

/** Columns the website reads from `accounts`. It never asks for a password or hash (BR-05); none exists. */
export const ACCOUNT_COLUMNS = 'id, center_id, role, full_name, username, status';

function isAdminRole(role: AccountRole): role is 'admin' | 'super_admin' {
  return role === 'admin' || role === 'super_admin';
}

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

/** Maps a PostgREST error from a direct table call (admin policies, spine "Mutations"). */
function dbError(error: { code?: string }): ApiError {
  if (error.code === '42501') return new ApiError('FORBIDDEN');
  return new ApiError('INTERNAL_ERROR');
}

async function invoke<T>(client: SupabaseClient, name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.functions.invoke(name, { body });
  if (error) throw await functionError(error);
  return data as T;
}

export interface ApiClock {
  now(): number;
  store: ActivityStore | null;
}

export function createSupabaseApi(
  client: SupabaseClient,
  clock: ApiClock = { now: () => Date.now(), store: browserStore() },
): AdminApi {
  async function loadAccount(userId: string): Promise<AdminAccount | null> {
    const { data, error } = await client.from('accounts').select(ACCOUNT_COLUMNS).eq('id', userId).single();
    if (error || !data) return null;
    const row = data as AdminAccount & { role: AccountRole; status: string };
    if (!isAdminRole(row.role) || row.status !== 'active') return null;
    return { id: row.id, center_id: row.center_id, role: row.role, full_name: row.full_name, username: row.username };
  }

  async function requireAccount(): Promise<AdminAccount> {
    const { data } = await client.auth.getUser();
    const account = data.user ? await loadAccount(data.user.id) : null;
    if (!account) throw new ApiError('FORBIDDEN');
    return account;
  }

  return {
    async login(identifier, password) {
      const tokens = await invoke<{ access_token: string; refresh_token: string }>(client, 'auth-login', {
        identifier,
        password,
        app: 'admin',
      });
      const { data, error } = await client.auth.setSession({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      });
      if (error || !data.user) throw new ApiError('INTERNAL_ERROR');
      const account = await loadAccount(data.user.id);
      if (!account) {
        // Defence in depth: auth-login already answers WRONG_APP for learners (E01-REQ-21).
        await client.auth.signOut();
        throw new ApiError('WRONG_APP');
      }
      markActive(clock.store, clock.now());
      return account;
    },

    async restoreSession() {
      const { data } = await client.auth.getSession();
      if (!data.session) return null;
      // E01-REQ-22: idle for more than 7 days, or ended on the server (`is_session_active()`).
      const idle = isIdleExpired(clock.store, clock.now());
      const active = idle ? false : (await client.rpc('is_session_active')).data !== false;
      if (!active) {
        await client.auth.signOut({ scope: 'local' });
        clearActive(clock.store);
        throw new ApiError('SESSION_ENDED');
      }
      const account = await loadAccount(data.session.user.id);
      if (!account) await client.auth.signOut();
      // Opening the website counts as use; this also starts the clock for sessions stored before this rule.
      else markActive(clock.store, clock.now());
      return account;
    },

    recordActivity() {
      markActive(clock.store, clock.now());
    },

    async logout() {
      await client.auth.signOut();
      clearActive(clock.store);
    },

    async listCourses() {
      const { data, error } = await client.from('courses').select('*').order('created_at', { ascending: true });
      if (error) throw dbError(error);
      return (data ?? []) as CourseRow[];
    },

    async createCourse(name) {
      const account = await requireAccount();
      const { data, error } = await client
        .from('courses')
        .insert({ center_id: account.center_id, name, status: 'active' })
        .select('*')
        .single();
      if (error || !data) throw dbError(error ?? {});
      return data as CourseRow;
    },

    async listCohorts() {
      const [cohorts, courses, enrollments] = await Promise.all([
        client.from('cohorts').select('*').order('created_at', { ascending: false }),
        client.from('courses').select('id, name'),
        client.from('enrollments').select('cohort_id').eq('status', 'active'),
      ]);
      const failure = cohorts.error ?? courses.error ?? enrollments.error;
      if (failure) throw dbError(failure);
      const courseNames = new Map((courses.data ?? []).map((c) => [c.id as string, c.name as string]));
      const counts = new Map<string, number>();
      for (const row of enrollments.data ?? []) {
        const id = row.cohort_id as string | null;
        if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
      }
      return ((cohorts.data ?? []) as CohortRow[]).map((cohort) => ({
        cohort,
        course_name: courseNames.get(cohort.course_id) ?? '',
        learner_count: counts.get(cohort.id) ?? 0,
      }));
    },

    async createCohort(input) {
      const account = await requireAccount();
      const { data, error } = await client
        .from('cohorts')
        .insert({ center_id: account.center_id, status: 'active', ...input })
        .select('*')
        .single();
      if (error || !data) throw dbError(error ?? {});
      return data as CohortRow;
    },

    async createLearner(input) {
      return invoke<CreatedAccount>(client, 'admin-create-account', { role: 'learner', ...input });
    },

    async changePassword(currentPassword, newPassword) {
      const account = await requireAccount();
      await invoke(client, 'account-set-password', { current_password: currentPassword, new_password: newPassword });
      // Changing the password ends the current session on the server, so sign in again with the new one.
      return this.login(account.username, newPassword);
    },
  };
}
