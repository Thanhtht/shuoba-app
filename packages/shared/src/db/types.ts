// Database types for the tables of story 1.
// Hand-written placeholder that mirrors supabase/migrations; replace it with the generated file:
//   supabase gen types typescript --local > packages/shared/src/db/types.ts
export type AccountRole = 'learner' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'locked' | 'anonymized';
export type ActiveHidden = 'active' | 'hidden';
export type EnrollmentStatus = 'active' | 'removed';

/** Note: no password or hash column exists on `accounts` (BR-05). */
export interface AccountRow {
  id: string;
  center_id: string;
  role: AccountRole;
  full_name: string;
  username: string;
  phone: string | null;
  status: AccountStatus;
  device_limit: number;
  must_set_password: boolean;
  created_via: 'admin';
  created_by: string | null;
  created_at: string;
  anonymized_at: string | null;
}

export interface CourseRow {
  id: string;
  center_id: string;
  name: string;
  short_description: string | null;
  /** Display order within the center (E02-REQ-02). */
  position: number;
  status: ActiveHidden;
  created_at: string;
}

export type LessonStatus = 'draft' | 'published' | 'hidden';

/** A02: one lesson of a course with its counts (E02-REQ-07). */
export interface LessonRow {
  id: string;
  name: string;
  short_description: string | null;
  position: number;
  status: LessonStatus;
  first_published_at: string | null;
  video_count: number;
  word_count: number;
  question_count: number;
}

export interface CohortRow {
  id: string;
  center_id: string;
  course_id: string;
  name: string;
  end_date: string;
  status: ActiveHidden;
  created_at: string;
}

export interface EnrollmentRow {
  id: string;
  center_id: string;
  account_id: string;
  course_id: string;
  cohort_id: string | null;
  access_end_date: string;
  status: EnrollmentStatus;
  created_via: 'admin';
  created_at: string;
}

/** Row returned by the `get_my_courses()` SQL function. */
export interface MyCourseRow {
  enrollment_id: string;
  course_id: string;
  course_name: string;
  cohort_id: string | null;
  cohort_name: string | null;
  access_end_date: string;
  is_expired: boolean;
  days_left: number;
  /** Completed published lessons; an expired course keeps its progress (E03-REQ-05). */
  lessons_done: number;
  /** Published lessons only (BR-12). */
  lessons_total: number;
  enrolled_at: string;
}

/** Row returned by the `get_course_lessons()` SQL function: one published lesson on the learner's course path. */
export interface CourseLessonRow {
  lesson_id: string;
  lesson_number: number;
  name: string;
  short_description: string | null;
  state: 'done' | 'open' | 'locked';
  /** The lesson "Học tiếp" opens; no row has it once every lesson is done. */
  is_next: boolean;
  /** First word of the next lesson, for the "Học tiếp" card. */
  first_hanzi: string | null;
  /** Best quiz score in whole percent (rounded down); null when the learner has no attempt (E04-REQ-31). */
  best_score_percent: number | null;
}

/** Row returned by the `get_review_words()` SQL function: a word of an open lesson, for the flip-card review. */
export interface ReviewWordRow {
  id: string;
  hanzi: string;
  pinyin: string;
  meaning: string;
  audio_status: 'pending' | 'ready' | 'failed';
  /** Storage path in the private `lesson-audio` bucket. */
  audio_path: string | null;
}
