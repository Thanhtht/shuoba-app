// All calls of the admin website to the backend. Components see only the `AdminApi` interface,
// so tests plug in a fake. Edge Functions are called through supabase-js (`functions.invoke`).
import { FunctionsHttpError, type SupabaseClient } from '@supabase/supabase-js';
import {
  isErrorCode,
  type AccountRole,
  type AccountStatus,
  type CohortRow,
  type CourseRow,
  type EnrollmentStatus,
} from '@shuoba/shared';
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
  /** True until the account sets a personal password (BR-04): the website then shows only the password screen. */
  must_set_password: boolean;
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

export interface LearnerSummary {
  id: string;
  full_name: string;
  username: string;
  phone: string | null;
  status: AccountStatus;
  device_limit: number;
}

/** One row of A05: the learner and the names of the Lớp with an active enrollment. */
export interface LearnerListItem {
  learner: LearnerSummary;
  cohorts: { id: string; name: string }[];
}

export interface LearnerEnrollment {
  id: string;
  cohort_id: string | null;
  cohort_name: string;
  course_name: string;
  access_end_date: string;
  status: EnrollmentStatus;
}

/** A07: one learner with every enrollment (removed ones included, shown as removed). */
export interface LearnerDetail {
  learner: LearnerSummary;
  enrollments: LearnerEnrollment[];
}

export interface ResetResult {
  account_id: string;
  username: string;
  phone: string | null;
  one_time_password: string;
}

/** A11: one admin account of the center (E01-REQ-36). */
export interface AdminListItem {
  id: string;
  full_name: string;
  username: string;
  role: 'admin' | 'super_admin';
  status: AccountStatus;
}

export interface AuditEntry {
  id: string;
  created_at: string;
  action: string;
  actor_name: string | null;
  target_name: string | null;
  details: Record<string, unknown>;
}

export interface AdminApi {
  /** Signs in through `auth-login` with `app: "admin"`; refuses learner accounts (INV-3). */
  login(identifier: string, password: string): Promise<AdminAccount>;
  /**
   * The account of the stored session, or null. Throws SESSION_ENDED when the session was idle for more than
   * 7 days or the server no longer knows it (E01-REQ-22); the stored session is cleared first.
   */
  restoreSession(): Promise<AdminAccount | null>;
  /**
   * Checks with the server that the stored session still exists (a lock, a reset or a newer login ends it).
   * Throws SESSION_ENDED and clears the stored session when it ended. Does not count as use (E01-REQ-22).
   */
  verifySession(): Promise<void>;
  /** Remembers that the teacher is using the website now (E01-REQ-22). */
  recordActivity(): void;
  logout(): Promise<void>;
  listCourses(): Promise<CourseRow[]>;
  createCourse(name: string): Promise<CourseRow>;
  listCohorts(): Promise<CohortListItem[]>;
  createCohort(input: { name: string; course_id: string; end_date: string }): Promise<CohortRow>;
  createLearner(input: NewLearnerInput): Promise<CreatedAccount>;
  /** A11: the center's admin accounts; only a super_admin can read them (E01-REQ-36). */
  listAdmins(): Promise<AdminListItem[]>;
  /** Creates a teacher (admin) account; its one-time password is shown once (E01-REQ-36). */
  createAdmin(input: { full_name: string; username: string }): Promise<CreatedAccount>;
  /** A05: the center's learners with their Lớp (E01-REQ-28). */
  listLearners(): Promise<LearnerListItem[]>;
  /** A07: one learner with all enrollments (E01-REQ-29). */
  getLearner(accountId: string): Promise<LearnerDetail>;
  /** Adds an existing learner to a Lớp; access ends on the Lớp's end date (E01-REQ-27). */
  enrollLearner(accountId: string, cohortId: string): Promise<void>;
  /** Applies a new access end date (`YYYY-MM-DD`) at once (E01-REQ-30). */
  setAccessEndDate(enrollmentId: string, date: string): Promise<void>;
  /** Blocks the course for the learner at once (E01-REQ-31). */
  removeEnrollment(enrollmentId: string): Promise<void>;
  /** New one-time password, shown once; the learner's sessions end (E01-REQ-32). */
  resetPassword(accountId: string): Promise<ResetResult>;
  /** Replaces the learner's full name (BRD QT-10). The login name never changes (BR-02a). */
  setFullName(accountId: string, fullName: string): Promise<void>;
  /** Applies from the learner's next login (E01-REQ-33). */
  setDeviceLimit(accountId: string, limit: number): Promise<void>;
  /** Locks or unlocks; a lock ends the learner's sessions (E01-REQ-34, E01-REQ-45). */
  setAccountStatus(accountId: string, status: 'active' | 'locked'): Promise<void>;
  /** Erases name, phone and login; keeps learning records (E01-REQ-35). */
  anonymizeAccount(accountId: string, confirmUsername: string): Promise<void>;
  /** Removes a Lớp from the default list and keeps its records (E01-REQ-34). */
  hideCohort(cohortId: string): Promise<void>;
  /** The latest audit rows with names (E01-REQ-37). */
  listAuditLog(): Promise<AuditEntry[]>;
  /** Replaces the signed-in account's password, then signs in again because the old session ends. */
  changePassword(currentPassword: string, newPassword: string): Promise<AdminAccount>;
}

/** Columns the website reads from `accounts`. It never asks for a password or hash (BR-05); none exists. */
export const ACCOUNT_COLUMNS = 'id, center_id, role, full_name, username, status, must_set_password';
const LEARNER_COLUMNS = 'id, full_name, username, phone, status, device_limit';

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
function dbError(error: { code?: string; message?: string }): ApiError {
  // SQL functions raise an error code as their message (NOT_FOUND, FORBIDDEN, SESSION_ENDED...).
  if (isErrorCode(error.message)) return new ApiError(error.message);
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
    return {
      id: row.id,
      center_id: row.center_id,
      role: row.role,
      full_name: row.full_name,
      username: row.username,
      must_set_password: row.must_set_password,
    };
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

    async verifySession() {
      const { data } = await client.auth.getSession();
      if (!data.session) return;
      const { data: active, error } = await client.rpc('is_session_active');
      // A network error is not proof that the session ended: keep the teacher signed in.
      if (error || active !== false) return;
      await client.auth.signOut({ scope: 'local' });
      clearActive(clock.store);
      throw new ApiError('SESSION_ENDED');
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

    async createAdmin(input) {
      return invoke<CreatedAccount>(client, 'admin-create-account', { role: 'admin', ...input });
    },

    async listAdmins() {
      const { data, error } = await client
        .from('accounts')
        .select('id, full_name, username, role, status')
        .in('role', ['admin', 'super_admin'])
        .order('full_name', { ascending: true });
      if (error) throw dbError(error);
      return (data ?? []) as unknown as AdminListItem[];
    },

    async listLearners() {
      const [learners, enrollments, cohorts] = await Promise.all([
        client.from('accounts').select(LEARNER_COLUMNS).eq('role', 'learner').order('full_name', { ascending: true }),
        client.from('enrollments').select('account_id, cohort_id').eq('status', 'active'),
        client.from('cohorts').select('id, name'),
      ]);
      const failure = learners.error ?? enrollments.error ?? cohorts.error;
      if (failure) throw dbError(failure);
      const names = new Map((cohorts.data ?? []).map((c) => [c.id as string, c.name as string]));
      const byLearner = new Map<string, { id: string; name: string }[]>();
      for (const row of enrollments.data ?? []) {
        const cohortId = row.cohort_id as string | null;
        if (!cohortId) continue;
        const list = byLearner.get(row.account_id as string) ?? [];
        list.push({ id: cohortId, name: names.get(cohortId) ?? '' });
        byLearner.set(row.account_id as string, list);
      }
      return ((learners.data ?? []) as unknown as LearnerSummary[]).map((learner) => ({
        learner,
        cohorts: byLearner.get(learner.id) ?? [],
      }));
    },

    async getLearner(accountId) {
      const [learner, enrollments, cohorts, courses] = await Promise.all([
        client.from('accounts').select(LEARNER_COLUMNS).eq('id', accountId).eq('role', 'learner').maybeSingle(),
        client
          .from('enrollments')
          .select('id, cohort_id, course_id, access_end_date, status')
          .eq('account_id', accountId)
          .order('created_at', { ascending: true }),
        client.from('cohorts').select('id, name'),
        client.from('courses').select('id, name'),
      ]);
      const failure = learner.error ?? enrollments.error ?? cohorts.error ?? courses.error;
      if (failure) throw dbError(failure);
      if (!learner.data) throw new ApiError('NOT_FOUND');
      const cohortNames = new Map((cohorts.data ?? []).map((c) => [c.id as string, c.name as string]));
      const courseNames = new Map((courses.data ?? []).map((c) => [c.id as string, c.name as string]));
      return {
        learner: learner.data as unknown as LearnerSummary,
        enrollments: (enrollments.data ?? []).map((row) => ({
          id: row.id as string,
          cohort_id: row.cohort_id as string | null,
          cohort_name: cohortNames.get(row.cohort_id as string) ?? '',
          course_name: courseNames.get(row.course_id as string) ?? '',
          access_end_date: row.access_end_date as string,
          status: row.status as EnrollmentStatus,
        })),
      };
    },

    async enrollLearner(accountId, cohortId) {
      const { error } = await client.rpc('enroll_learner', { p_account_id: accountId, p_cohort_id: cohortId });
      if (error) throw dbError(error);
    },

    async setAccessEndDate(enrollmentId, date) {
      const { error } = await client.from('enrollments').update({ access_end_date: date }).eq('id', enrollmentId);
      if (error) throw dbError(error);
    },

    async removeEnrollment(enrollmentId) {
      const { error } = await client.from('enrollments').update({ status: 'removed' }).eq('id', enrollmentId);
      if (error) throw dbError(error);
    },

    async resetPassword(accountId) {
      const result = await invoke<Omit<ResetResult, 'account_id'>>(client, 'admin-reset-password', { account_id: accountId });
      return { account_id: accountId, ...result };
    },

    async setFullName(accountId, fullName) {
      const name = fullName.trim();
      if (!name) throw new ApiError('FULL_NAME_REQUIRED');
      const { error } = await client.from('accounts').update({ full_name: name }).eq('id', accountId);
      if (error) throw dbError(error);
    },

    async setDeviceLimit(accountId, limit) {
      const { error } = await client.from('accounts').update({ device_limit: limit }).eq('id', accountId);
      if (error) throw dbError(error);
    },

    async setAccountStatus(accountId, status) {
      const { error } = await client.rpc('set_account_status', { p_account_id: accountId, p_status: status });
      if (error) throw dbError(error);
    },

    async anonymizeAccount(accountId, confirmUsername) {
      await invoke(client, 'admin-anonymize-account', { account_id: accountId, confirm_username: confirmUsername });
    },

    async hideCohort(cohortId) {
      const { error } = await client.from('cohorts').update({ status: 'hidden' }).eq('id', cohortId);
      if (error) throw dbError(error);
    },

    async listAuditLog() {
      const { data, error } = await client.rpc('get_audit_log', { p_limit: 200 });
      if (error) throw dbError(error);
      return (data ?? []) as AuditEntry[];
    },

    async changePassword(currentPassword, newPassword) {
      const account = await requireAccount();
      await invoke(client, 'account-set-password', { current_password: currentPassword, new_password: newPassword });
      // Changing the password ends the current session on the server, so sign in again with the new one.
      return this.login(account.username, newPassword);
    },
  };
}
