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
  type LessonRow,
  type LessonStatus,
} from '@shuoba/shared';
import type { LessonContent, NotesDoc, VideoKind, WordAudioStatus } from '@shuoba/lesson-view';
import type { ApiErrorCode } from '../i18n/vi.ts';
import { browserStore, clearActive, isIdleExpired, markActive, type ActivityStore } from './idle.ts';
import { startTusUpload, type UploadHandle, type UploadStatus } from './videoUpload.ts';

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

/** Study status of a learner in a Lớp; decided only by the database (E04-REQ-41..46, E04-REQ-64, AD-49). */
export type CohortLearnerStatus = 'expired' | 'locked' | 'password_not_set' | 'finished' | 'behind' | 'studying';

/** One learner row of the Lớp overview (A09) and of both Excel sheets. */
export interface CohortLearnerRow {
  account_id: string;
  enrollment_id: string;
  full_name: string;
  username: string;
  phone: string | null;
  access_end_date: string;
  ends_soon: boolean;
  status: CohortLearnerStatus;
  idle_days: number;
  /** Calendar days since the last study (Vietnam time); null when the learner never studied. */
  days_since_study: number | null;
  last_study_at: string | null;
  started: boolean;
  /** The next lesson to do; null when every lesson is done. */
  current_lesson_number: number | null;
  lessons_done: number;
  lessons_total: number;
  latest_score_percent: number | null;
  latest_passed: boolean | null;
  /** One entry per published lesson, in lesson order. */
  cells: { lesson_id: string; completed: boolean; best_score_percent: number | null }[];
}

/** E04-REQ-35: the Lớp overview with every learner (not one page) so the Excel file holds them all (E04-REQ-58). */
export interface CohortProgress {
  cohort: { id: string; name: string; end_date: string; course_name: string };
  lessons: { id: string; number: number; name: string }[];
  learners: CohortLearnerRow[];
}

/** E04-REQ-50: one enrolled course on the learner detail page. */
export interface LearnerCourseProgress {
  enrollment_id: string;
  course_id: string;
  course_name: string;
  cohort_name: string | null;
  lessons: {
    lesson_id: string;
    lesson_number: number;
    name: string;
    completed_at: string | null;
    best_score_percent: number | null;
    attempt_count: number;
  }[];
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

export interface CourseInput {
  name: string;
  short_description: string | null;
}

/** An unfinished video upload of a lesson (E02-REQ-64). `file_stored` is true when only the final step is missing. */
export interface VideoUploadRow {
  id: string;
  video_id: string | null;
  kind: VideoKind;
  title: string;
  size_bytes: number;
  file_path: string;
  created_at: string;
  file_stored: boolean;
}

export interface NewVideoInput {
  lessonId: string;
  title: string;
  kind: VideoKind;
  sizeBytes: number;
  /** Set to replace the file of an existing video; title, type and position stay (E02-REQ-33). */
  videoId?: string;
}

/** One word of a pasted list, as the teacher confirmed it (E02-REQ-38, 39). */
export interface WordInput {
  hanzi: string;
  pinyin: string;
  meaning: string;
}

/** One question as the teacher typed it (E02-REQ-53): 2 to 4 answers and the index of the correct one. */
export interface QuestionInput {
  text: string;
  answers: string[];
  correctIndex: number;
  /** E04-REQ-01: shown to the learner after submission. Empty removes it; left out keeps the stored text. */
  explanation?: string;
}

/** What only a teacher may read about a question: the correct answer and the explanation (AD-44). */
export interface QuestionKey {
  correctAnswerId: string;
  explanation: string | null;
}

export interface VoiceOption {
  name: string;
  gender: string;
  kind: 'Standard' | 'WaveNet' | 'Other';
}

export interface VoiceChoices {
  voices: VoiceOption[];
  currentVoice: string;
  /** True when the server already converts text to Traditional before it calls Google (fallback of the voice check). */
  convertToTraditional: boolean;
}

/** One sample of the voice check: `audioBase64` is an MP3, or null when Google did not make this one. */
export interface VoiceSample {
  word: string;
  audioBase64: string | null;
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
  /** E02-REQ-02: applies the new name and short description at once. */
  updateCourse(courseId: string, input: CourseInput): Promise<void>;
  /** E02-REQ-03: hides a course from new Lớp, or shows it again. Learners keep access (E02-REQ-04). Never a delete (BR-13). */
  setCourseStatus(courseId: string, status: 'active' | 'hidden'): Promise<void>;
  /** E02-REQ-02: saves the whole display order of the center's courses. */
  reorderCourses(courseIds: string[]): Promise<void>;
  /** A02: the lessons of a course in order, with counts (E02-REQ-07). */
  listLessons(courseId: string): Promise<LessonRow[]>;
  /** E02-REQ-06: adds a draft lesson at the end of the course; returns its id. */
  createLesson(courseId: string, input: CourseInput): Promise<string>;
  updateLesson(lessonId: string, input: CourseInput): Promise<void>;
  /** E02-REQ-09, 11: publishes a draft, hides a published lesson, or shows a hidden one. */
  setLessonStatus(lessonId: string, status: Exclude<LessonStatus, 'draft'>): Promise<void>;
  /** E02-REQ-13: deletes a lesson that was never published, then removes its files. */
  deleteDraftLesson(lessonId: string): Promise<void>;
  reorderLessons(courseId: string, lessonIds: string[]): Promise<void>;
  /** One content shape for the preview and the learner app (AD-26). */
  getLessonContent(lessonId: string): Promise<LessonContent>;
  /** E02-REQ-18, 63: saves the notes; `expectedVersion` is the version the teacher opened (0 = none). Returns the new version. */
  saveLessonNotes(lessonId: string, doc: NotesDoc, expectedVersion: number): Promise<number>;
  /** E02-REQ-20: stores an already-shrunk image and returns its storage path. */
  uploadNoteImage(lessonId: string, image: Blob, extension: 'jpg' | 'png'): Promise<string>;
  /** A link to a stored file that works for 3 hours (BR-07). */
  getFileUrl(bucket: 'lesson-images' | 'lesson-videos' | 'lesson-audio', path: string): Promise<string>;
  /** The largest video file in bytes: 50 MB on the free plan, 200 MB on Pro (BR-08). */
  getVideoSizeLimit(): Promise<number>;
  /** The unfinished uploads of a lesson that are less than 24 hours old (E02-REQ-64). */
  listVideoUploads(lessonId: string): Promise<VideoUploadRow[]>;
  /** Step 1 of an upload (E02-REQ-25): the server checks the size and returns the stored file's path. */
  startVideoUpload(input: NewVideoInput): Promise<{ uploadId: string; filePath: string }>;
  /** Step 2: sends the file straight to storage in 6 MB parts, resuming after a network drop (E02-REQ-26, 27). */
  sendVideoFile(filePath: string, file: File, onStatus: (status: UploadStatus) => void): UploadHandle;
  /** Step 3: adds the video, or swaps the file of a replaced one and removes the old file (E02-REQ-33). */
  finishVideoUpload(uploadId: string, durationSeconds: number | null): Promise<string>;
  /** Cancels an upload; a replaced video keeps its old file (E02-REQ-34). */
  cancelVideoUpload(uploadId: string): Promise<void>;
  /** E02-REQ-35: deletes the record and the file for good. */
  deleteVideo(videoId: string): Promise<void>;
  /** E02-REQ-32: saves the title and type at once. */
  updateVideo(videoId: string, input: { title: string; kind: VideoKind }): Promise<void>;
  /** E02-REQ-32: saves the whole order of the lesson's videos. */
  reorderVideos(lessonId: string, videoIds: string[]): Promise<void>;
  /** E02-REQ-38..43: saves a checked word list. `append` adds after the existing words; `replace_all` makes the lesson hold exactly this list. Returns the ids of words that wait for audio. */
  saveVocabulary(lessonId: string, words: WordInput[], mode: 'append' | 'replace_all'): Promise<string[]>;
  /** E02-REQ-45: edits one word. New characters reset its audio; the same characters keep it (E02-REQ-47). */
  updateWord(wordId: string, input: WordInput): Promise<void>;
  /** Deletes one word and its audio file. */
  deleteWord(wordId: string): Promise<void>;
  /** E02-REQ-45: saves the whole order of the lesson's words. */
  reorderWords(lessonId: string, wordIds: string[]): Promise<void>;
  /** E02-REQ-46, 48: makes the audio of up to 20 words on the server. Throws TTS_LIMIT_REACHED at the monthly limit (E02-REQ-65). */
  generateWordAudio(wordIds: string[]): Promise<{ id: string; status: WordAudioStatus }[]>;
  /** E02-REQ-51: stores an own recording (MP3 or M4A, at most 2 MB) and uses it instead of the generated audio. */
  setWordRecording(lessonId: string, wordId: string, file: File): Promise<void>;
  /** E02-REQ-52: the Taiwan voices Google offers, and the current setting. */
  listVoices(): Promise<VoiceChoices>;
  /** E02-REQ-52: audio of sample words in the chosen voice, for a teacher to check. */
  makeVoiceSamples(words: string[], voice: string, convertToTraditional: boolean): Promise<VoiceSample[]>;
  /** E02-REQ-53, 54, 55: saves a question with its answer key in one step. `questionId` null adds it at the end. Returns its id. */
  saveQuestion(lessonId: string, questionId: string | null, input: QuestionInput): Promise<string>;
  /** E02-REQ-55, 59: deletes one question and its key for good. */
  deleteQuestion(questionId: string): Promise<void>;
  /** E02-REQ-55: saves the whole order of the lesson's questions. */
  reorderQuestions(lessonId: string, questionIds: string[]): Promise<void>;
  /** E02-REQ-56: the correct answer id of each question, keyed by question id. Teachers only; learners get nothing (BR-09). */
  listQuestionKeys(questionIds: string[]): Promise<Record<string, QuestionKey>>;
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
  /** A09: progress and status of every learner of a Lớp (E04-REQ-35). */
  getCohortProgress(cohortId: string): Promise<CohortProgress>;
  /** A07: lessons, completion dates, best scores and attempts per enrolled course (E04-REQ-50). */
  getLearnerProgress(accountId: string): Promise<LearnerCourseProgress[]>;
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

/** The public values the browser needs to talk to Storage directly (AD-3: no secret). */
export interface StorageEndpoint {
  url: string;
  anonKey: string;
}

function envStorageEndpoint(): StorageEndpoint {
  return { url: String(import.meta.env.VITE_SUPABASE_URL ?? ''), anonKey: String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '') };
}

export function createSupabaseApi(
  client: SupabaseClient,
  clock: ApiClock = { now: () => Date.now(), store: browserStore() },
  storageEndpoint: StorageEndpoint = envStorageEndpoint(),
): AdminApi {
  /** Removes the files that SQL queued. A failure leaves them in the queue for the next call (AD-31). */
  async function runCleanup(): Promise<void> {
    await client.functions.invoke('content-cleanup', { body: {} }).catch(() => undefined);
  }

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
      const { data, error } = await client
        .from('courses')
        .select('*')
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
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

    async updateCourse(courseId, input) {
      const name = input.name.trim();
      if (!name) throw new ApiError('BAD_REQUEST');
      const { error } = await client
        .from('courses')
        .update({ name, short_description: input.short_description?.trim() || null })
        .eq('id', courseId);
      if (error) throw dbError(error);
    },

    async setCourseStatus(courseId, status) {
      const { error } = await client.from('courses').update({ status }).eq('id', courseId);
      if (error) throw dbError(error);
    },

    async reorderCourses(courseIds) {
      const { error } = await client.rpc('reorder_courses', { p_ids: courseIds });
      if (error) throw dbError(error);
    },

    async listLessons(courseId) {
      const { data, error } = await client.rpc('list_course_lessons', { p_course_id: courseId });
      if (error) throw dbError(error);
      return (data ?? []) as LessonRow[];
    },

    async createLesson(courseId, input) {
      const { data, error } = await client.rpc('create_lesson', {
        p_course_id: courseId,
        p_name: input.name,
        p_short_description: input.short_description,
      });
      if (error || typeof data !== 'string') throw dbError(error ?? {});
      return data;
    },

    async updateLesson(lessonId, input) {
      const name = input.name.trim();
      if (!name) throw new ApiError('BAD_REQUEST');
      const { error } = await client
        .from('lessons')
        .update({ name, short_description: input.short_description?.trim() || null })
        .eq('id', lessonId);
      if (error) throw dbError(error);
    },

    async setLessonStatus(lessonId, status) {
      const { error } = await client.rpc('set_lesson_status', { p_lesson_id: lessonId, p_status: status });
      if (error) throw dbError(error);
    },

    async deleteDraftLesson(lessonId) {
      const { error } = await client.rpc('delete_draft_lesson', { p_lesson_id: lessonId });
      if (error) throw dbError(error);
      // The files of the lesson wait in a queue; this call removes them. A failure here leaves them for the next call.
      await runCleanup();
    },

    async reorderLessons(courseId, lessonIds) {
      const { error } = await client.rpc('reorder_lessons', { p_course_id: courseId, p_ids: lessonIds });
      if (error) throw dbError(error);
    },

    async getLessonContent(lessonId) {
      const { data, error } = await client.rpc('get_lesson_content', { p_lesson_id: lessonId });
      if (error || !data) throw dbError(error ?? {});
      return data as LessonContent;
    },

    async saveLessonNotes(lessonId, doc, expectedVersion) {
      const { data, error } = await client.rpc('save_lesson_notes', {
        p_lesson_id: lessonId,
        p_content: doc,
        p_expected_version: expectedVersion,
      });
      if (error || typeof data !== 'number') throw dbError(error ?? {});
      return data;
    },

    async uploadNoteImage(lessonId, image, extension) {
      const account = await requireAccount();
      // Every upload gets a new file name, so a replaced picture never shows an old cached copy (AD-31).
      const path = `${account.center_id}/${lessonId}/${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage
        .from('lesson-images')
        .upload(path, image, { contentType: extension === 'png' ? 'image/png' : 'image/jpeg', upsert: false });
      if (error) throw new ApiError('INTERNAL_ERROR');
      return path;
    },

    async getFileUrl(bucket, path) {
      const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 10_800);
      if (error || !data) throw new ApiError('INTERNAL_ERROR');
      return data.signedUrl;
    },

    async getVideoSizeLimit() {
      const { data, error } = await client.rpc('get_video_size_limit');
      if (error || typeof data !== 'number') throw dbError(error ?? {});
      return data;
    },

    async listVideoUploads(lessonId) {
      const { data, error } = await client.rpc('list_video_uploads', { p_lesson_id: lessonId });
      if (error) throw dbError(error);
      return (data ?? []) as VideoUploadRow[];
    },

    async startVideoUpload(input) {
      const { data, error } = await client.rpc('start_video_upload', {
        p_lesson_id: input.lessonId,
        p_title: input.title,
        p_kind: input.kind,
        p_size_bytes: input.sizeBytes,
        p_video_id: input.videoId ?? null,
      });
      const row = (Array.isArray(data) ? data[0] : data) as { upload_id?: string; file_path?: string } | null;
      if (error || !row?.upload_id || !row.file_path) throw dbError(error ?? {});
      return { uploadId: row.upload_id, filePath: row.file_path };
    },

    sendVideoFile(filePath, file, onStatus) {
      return startTusUpload(
        {
          supabaseUrl: storageEndpoint.url,
          anonKey: storageEndpoint.anonKey,
          async getAccessToken() {
            // A token lives one hour and an upload can take longer: ask for a fresh one before each request.
            const { data } = await client.auth.getSession();
            if (!data.session) throw new ApiError('SESSION_ENDED');
            return data.session.access_token;
          },
        },
        { file, bucket: 'lesson-videos', path: filePath, onStatus },
      );
    },

    async finishVideoUpload(uploadId, durationSeconds) {
      const { data, error } = await client.rpc('finish_video_upload', { p_upload_id: uploadId, p_duration_seconds: durationSeconds });
      if (error || typeof data !== 'string') throw dbError(error ?? {});
      await runCleanup(); // a replaced file waits in the queue
      return data;
    },

    async cancelVideoUpload(uploadId) {
      const { error } = await client.rpc('cancel_video_upload', { p_upload_id: uploadId });
      if (error) throw dbError(error);
      await runCleanup();
    },

    async deleteVideo(videoId) {
      const { error } = await client.rpc('delete_video', { p_video_id: videoId });
      if (error) throw dbError(error);
      await runCleanup();
    },

    async updateVideo(videoId, input) {
      const title = input.title.trim();
      if (!title) throw new ApiError('BAD_REQUEST');
      const { error } = await client.from('videos').update({ title, kind: input.kind }).eq('id', videoId);
      if (error) throw dbError(error);
    },

    async reorderVideos(lessonId, videoIds) {
      const { error } = await client.rpc('reorder_lesson_items', { p_lesson_id: lessonId, p_kind: 'videos', p_ids: videoIds });
      if (error) throw dbError(error);
    },

    async saveVocabulary(lessonId, words, mode) {
      const { data, error } = await client.rpc('save_vocabulary', {
        p_lesson_id: lessonId,
        p_items: words.map((w) => ({ hanzi: w.hanzi, pinyin: w.pinyin, meaning: w.meaning })),
        p_mode: mode,
      });
      if (error) throw dbError(error);
      if (mode === 'replace_all') await runCleanup(); // audio files of the removed words wait in the queue
      return ((data ?? []) as { id: string }[]).map((row) => row.id);
    },

    async updateWord(wordId, input) {
      const { error } = await client.rpc('update_vocabulary_item', {
        p_id: wordId,
        p_hanzi: input.hanzi,
        p_pinyin: input.pinyin,
        p_meaning: input.meaning,
      });
      if (error) throw dbError(error);
      await runCleanup();
    },

    async deleteWord(wordId) {
      const { error } = await client.rpc('delete_vocabulary_item', { p_id: wordId });
      if (error) throw dbError(error);
      await runCleanup();
    },

    async reorderWords(lessonId, wordIds) {
      const { error } = await client.rpc('reorder_lesson_items', { p_lesson_id: lessonId, p_kind: 'vocabulary', p_ids: wordIds });
      if (error) throw dbError(error);
    },

    async saveQuestion(lessonId, questionId, input) {
      const { data, error } = await client.rpc('save_question', {
        p_lesson_id: lessonId,
        p_question_id: questionId,
        p_text: input.text,
        p_answers: input.answers,
        p_correct_index: input.correctIndex,
        p_explanation: input.explanation ?? null,
      });
      if (error || typeof data !== 'string') throw dbError(error ?? {});
      return data;
    },

    async deleteQuestion(questionId) {
      const { error } = await client.rpc('delete_question', { p_id: questionId });
      if (error) throw dbError(error);
    },

    async reorderQuestions(lessonId, questionIds) {
      const { error } = await client.rpc('reorder_lesson_items', { p_lesson_id: lessonId, p_kind: 'questions', p_ids: questionIds });
      if (error) throw dbError(error);
    },

    async listQuestionKeys(questionIds) {
      if (questionIds.length === 0) return {};
      const { data, error } = await client.from('question_answer_keys').select('question_id, correct_answer_id, explanation').in('question_id', questionIds);
      if (error) throw dbError(error);
      return Object.fromEntries(
        ((data ?? []) as { question_id: string; correct_answer_id: string; explanation: string | null }[]).map((row) => [
          row.question_id,
          { correctAnswerId: row.correct_answer_id, explanation: row.explanation },
        ]),
      );
    },

    async generateWordAudio(wordIds) {
      const data = await invoke<{ results: { id: string; status: WordAudioStatus }[] }>(client, 'tts-generate', { vocabulary_item_ids: wordIds });
      return data.results;
    },

    async setWordRecording(lessonId, wordId, file) {
      const account = await requireAccount();
      const extension = /\.m4a$/i.test(file.name) ? 'm4a' : 'mp3';
      // Every upload gets a new file name (AD-31).
      const path = `${account.center_id}/${lessonId}/${wordId}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await client.storage
        .from('lesson-audio')
        .upload(path, file, { contentType: extension === 'm4a' ? 'audio/mp4' : 'audio/mpeg', upsert: false });
      if (uploadError) throw new ApiError('INTERNAL_ERROR');
      const { error } = await client.rpc('set_vocabulary_recording', { p_id: wordId, p_path: path });
      if (error) throw dbError(error);
      await runCleanup(); // the audio file that the recording replaced
    },

    async listVoices() {
      const data = await invoke<{ voices: VoiceOption[]; current_voice: string; convert_to_traditional: boolean }>(client, 'tts-voice-check', { action: 'voices' });
      return { voices: data.voices, currentVoice: data.current_voice, convertToTraditional: data.convert_to_traditional };
    },

    async makeVoiceSamples(words, voice, convertToTraditional) {
      const data = await invoke<{ samples: { word: string; audio_base64: string | null }[] }>(client, 'tts-voice-check', {
        action: 'samples',
        words,
        voice,
        convert_to_traditional: convertToTraditional,
      });
      return data.samples.map((s) => ({ word: s.word, audioBase64: s.audio_base64 }));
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

    async getCohortProgress(cohortId) {
      const { data, error } = await client.rpc('get_cohort_progress', { p_cohort_id: cohortId });
      if (error) throw dbError(error);
      return data as unknown as CohortProgress;
    },

    async getLearnerProgress(accountId) {
      const { data, error } = await client.rpc('get_learner_progress', { p_account_id: accountId });
      if (error) throw dbError(error);
      return (data ?? []) as unknown as LearnerCourseProgress[];
    },

    async changePassword(currentPassword, newPassword) {
      const account = await requireAccount();
      await invoke(client, 'account-set-password', { current_password: currentPassword, new_password: newPassword });
      // Changing the password ends the current session on the server, so sign in again with the new one.
      return this.login(account.username, newPassword);
    },
  };
}
