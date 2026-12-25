// All calls of the learner app to the backend. Components see only the `LearnerApi` interface,
// so tests plug in a fake. Edge Functions go through supabase-js (`functions.invoke`); courses through the
// `get_my_courses()` SQL function, never a direct table read (BR-06 is enforced by the database).
import { FunctionsHttpError, isAuthRetryableFetchError, type SupabaseClient } from '@supabase/supabase-js';
import { isErrorCode, validatePhone, type CourseLessonRow, type MyCourseRow, type ReviewWordRow } from '@shuoba/shared';
import type { LessonContent, QuizResult, QuizSubmitItem } from '@shuoba/lesson-view';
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
  /** Shown on S10; never edited (BR-02a). */
  username: string;
  /** E.164, or null when the account has no phone number. */
  phone: string | null;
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
  /** Replaces the login phone number (E01-REQ-18); returns the stored number. Throws PHONE_INVALID or PHONE_TAKEN. */
  changePhone(phone: string): Promise<string>;
  /** E03-REQ-06: the published lessons of one course with done / open / locked, through `get_course_lessons()`. */
  getCourseLessons(courseId: string): Promise<CourseLessonRow[]>;
  /** E03-REQ-48: all words of the open lessons of one course, through `get_review_words()`. */
  getReviewWords(courseId: string): Promise<ReviewWordRow[]>;
  /** E03-REQ-14: the content of an open lesson; a locked one throws LESSON_LOCKED. */
  getLessonContent(lessonId: string): Promise<LessonContent>;
  /** E03-REQ-19: records the completion once; returns its date. Throws LESSON_LOCKED or LESSON_HAS_QUESTIONS. */
  markLessonDone(lessonId: string): Promise<string>;
  /** E04-REQ-12: sends the answers of one quiz; the server grades and stores the attempt (one per submission id). */
  submitQuiz(lessonId: string, submissionId: string, items: QuizSubmitItem[]): Promise<QuizResult>;
  /** E04-REQ-27, 30: the learner's latest attempt of a lesson, or null. */
  getLatestQuizAttempt(lessonId: string): Promise<QuizResult | null>;
  /**
   * A link to a stored file that works for 3 hours (BR-07). The link is kept in memory and reused for up to
   * 2 h 50 min, so a repeated word plays from the phone's own cache; `fresh` always asks the server again.
   */
  getFileUrl(bucket: 'lesson-images' | 'lesson-videos' | 'lesson-audio', path: string, options?: { fresh?: boolean }): Promise<string>;
  /** Ends this phone's session on the server and clears it here (E01-REQ-17). */
  logout(): Promise<void>;
  /** Clears the stored session after the server ended it. Never throws. */
  forgetSession(): Promise<void>;
}

/** Error codes the SQL functions raise as their message (`SESSION_ENDED`, `PHONE_INVALID`, `PHONE_TAKEN`, `FORBIDDEN`). */
export function rpcError(error: { message?: string; code?: string }): ApiError {
  const code = error.message;
  if (isErrorCode(code)) return new ApiError(code);
  // A request that never reached the server (no signal) has no database error code; a server problem does.
  if (!error.code) return new ApiError('NETWORK');
  return new ApiError('INTERNAL_ERROR');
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

async function invoke<T>(client: SupabaseClient, name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.functions.invoke(name, { body });
  if (error) throw await functionError(error);
  return data as T;
}

/** Links last 3 hours; the app reuses one for 2 h 50 min and never writes it to storage (AD-41). */
const LINK_REUSE_MS = (2 * 60 + 50) * 60 * 1000;

export function createSupabaseApi(client: SupabaseClient): LearnerApi {
  const linkCache = new Map<string, { url: string; until: number }>();

  /**
   * Own account through `get_my_account()`: an ended session raises SESSION_ENDED (E01-REQ-11) instead of
   * returning nothing. Returns null for anything that is not an active learner.
   */
  async function loadAccount(): Promise<LearnerAccount | null> {
    const { data, error } = await client.rpc('get_my_account');
    if (error) throw rpcError(error);
    const row = (Array.isArray(data) ? data[0] : data) as
      | { id: string; role: string; status: string; full_name: string; username: string; phone: string | null; must_set_password: boolean }
      | undefined;
    if (!row || row.role !== 'learner' || row.status !== 'active') return null;
    return {
      id: row.id,
      full_name: row.full_name,
      username: row.username,
      phone: row.phone,
      must_set_password: row.must_set_password,
    };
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
      const account = await loadAccount();
      if (!account) {
        // Defence in depth: auth-login already answers WRONG_APP for admins (INV-3).
        await client.auth.signOut();
        throw new ApiError('WRONG_APP');
      }
      return account;
    },

    async restoreSession() {
      const { data, error } = await client.auth.getSession();
      // AD-41: a phone without signal must not look signed out. The stored session is kept and the caller shows "offline".
      if (!data.session && error && isAuthRetryableFetchError(error)) throw new ApiError('NETWORK');
      if (!data.session) return null;
      try {
        const account = await loadAccount();
        if (!account) await client.auth.signOut({ scope: 'local' });
        return account;
      } catch (e) {
        // SESSION_ENDED or ACCOUNT_LOCKED: the server refuses this session, so drop it here and tell the caller.
        if (e instanceof ApiError && (e.code === 'SESSION_ENDED' || e.code === 'ACCOUNT_LOCKED')) {
          await client.auth.signOut({ scope: 'local' });
        }
        throw e;
      }
    },

    async setPassword(currentPassword, newPassword) {
      await invoke(client, 'account-set-password', { current_password: currentPassword, new_password: newPassword });
    },

    async getMyCourses() {
      const { data, error } = await client.rpc('get_my_courses');
      if (error) throw rpcError(error);
      return (data ?? []) as MyCourseRow[];
    },

    async getCourseLessons(courseId) {
      const { data, error } = await client.rpc('get_course_lessons', { p_course_id: courseId });
      if (error) throw rpcError(error);
      return (data ?? []) as CourseLessonRow[];
    },

    async getReviewWords(courseId) {
      const { data, error } = await client.rpc('get_review_words', { p_course_id: courseId });
      if (error) throw rpcError(error);
      return (data ?? []) as ReviewWordRow[];
    },

    async getLessonContent(lessonId) {
      const { data, error } = await client.rpc('get_lesson_content', { p_lesson_id: lessonId });
      if (error || !data) throw rpcError(error ?? {});
      return data as LessonContent;
    },

    async markLessonDone(lessonId) {
      const { data, error } = await client.rpc('mark_lesson_done', { p_lesson_id: lessonId });
      if (error || typeof data !== 'string') throw rpcError(error ?? {});
      return data;
    },

    async submitQuiz(lessonId, submissionId, items) {
      const { data, error } = await client.rpc('submit_quiz', { p_lesson_id: lessonId, p_submission_id: submissionId, p_items: items });
      if (error || !data) throw rpcError(error ?? {});
      return data as QuizResult;
    },

    async getLatestQuizAttempt(lessonId) {
      const { data, error } = await client.rpc('get_latest_quiz_attempt', { p_lesson_id: lessonId });
      if (error) throw rpcError(error);
      return (data ?? null) as QuizResult | null;
    },

    async getFileUrl(bucket, path, options) {
      const key = `${bucket}/${path}`;
      const now = Date.now();
      const kept = linkCache.get(key);
      if (kept && !options?.fresh && now < kept.until) return kept.url;
      const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 10_800);
      if (error || !data) throw new ApiError(error && /fetch|network/i.test(error.message) ? 'NETWORK' : 'INTERNAL_ERROR');
      linkCache.set(key, { url: data.signedUrl, until: now + LINK_REUSE_MS });
      return data.signedUrl;
    },

    async changePhone(phone) {
      const checked = validatePhone(phone);
      if (!checked.ok) throw new ApiError(checked.code);
      const { error } = await client.rpc('change_my_phone', { p_phone: checked.value });
      if (error) throw rpcError(error);
      return checked.value;
    },

    async logout() {
      // 'local' ends only this phone's session on the server (E01-REQ-17).
      linkCache.clear();
      await client.auth.signOut({ scope: 'local' });
    },

    async forgetSession() {
      linkCache.clear();
      try {
        await client.auth.signOut({ scope: 'local' });
      } catch {
        // The session is already gone on the server; nothing more to clear.
      }
    },
  };
}
