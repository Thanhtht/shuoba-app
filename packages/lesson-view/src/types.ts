// The shape of `get_lesson_content()` (arch-epic AD-26, AD-29). The same object feeds the admin preview and the learner
// app. It never holds a correct answer.
import type { NotesDoc } from './notes.ts';

export type LessonStatus = 'draft' | 'published' | 'hidden';
export type VideoKind = 'lecture' | 'situation';

export interface LessonVideo {
  id: string;
  kind: VideoKind;
  title: string;
  position: number;
  /** Storage path in the private `lesson-videos` bucket; the view turns it into a 3-hour link (BR-07). */
  file_path: string;
  size_bytes: number;
  duration_seconds: number | null;
}

export type WordAudioStatus = 'pending' | 'ready' | 'failed';

export interface LessonWord {
  id: string;
  position: number;
  hanzi: string;
  pinyin: string;
  meaning: string;
  /** `pending`: audio is still being made; `failed`: it could not be made (the teacher can retry). */
  audio_status: WordAudioStatus;
  audio_source: 'generated' | 'recorded' | null;
  /** Storage path in the private `lesson-audio` bucket; the view turns it into a 3-hour link (BR-07). */
  audio_path: string | null;
}

export interface LessonAnswer {
  id: string;
  text: string;
}

/** A multiple-choice question. It never holds the correct answer (BR-09, AD-29): that stays on the server. */
export interface LessonQuestion {
  id: string;
  position: number;
  text: string;
  /** 2 to 4 answers. */
  answers: LessonAnswer[];
}

/** What the learner sees of a quiz before submitting (E04-REQ-30): never a correct answer. */
export interface LessonQuizStatus {
  attempt_count: number;
  best_score_percent: number | null;
}

/** One question of a stored attempt, as the learner saw it, with the answer key (shown only after submission, BR-09). */
export interface QuizAttemptItem {
  question_id: string;
  text: string;
  /** The answers in the order shown. */
  answers: LessonAnswer[];
  chosen_answer_id: string;
  correct_answer_id: string;
  explanation: string | null;
}

/** The graded attempt that `submit_quiz()` and `get_latest_quiz_attempt()` return (arch-epic E04, "Attempt result"). */
export interface QuizResult {
  attempt_id: string;
  submitted_at: string;
  correct_count: number;
  total_count: number;
  /** Whole percent, rounded down by the database (AD-47). */
  score_percent: number;
  passed: boolean;
  /** This attempt completed the lesson for the first time. */
  completed_lesson: boolean;
  completed_course: boolean;
  best_score_percent: number;
  attempt_count: number;
  items: QuizAttemptItem[];
}

/** One question of a submission, in the order shown. */
export interface QuizSubmitItem {
  question_id: string;
  answer_ids: string[];
  chosen_answer_id: string;
}

export interface LessonContent {
  lesson: {
    id: string;
    course_id: string;
    name: string;
    short_description: string | null;
    status: LessonStatus;
    position: number;
  };
  notes: { content: NotesDoc; version: number } | null;
  videos: LessonVideo[];
  vocabulary: LessonWord[];
  questions: LessonQuestion[];
  /** Only for learners; null for a teacher. */
  quiz?: LessonQuizStatus | null;
}
