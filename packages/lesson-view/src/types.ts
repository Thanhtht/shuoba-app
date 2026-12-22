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
}
