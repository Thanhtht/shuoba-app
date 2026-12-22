// The shape of `get_lesson_content()` (arch-epic AD-26, AD-29). The same object feeds the admin preview and the learner
// app. It never holds a correct answer. Later stories fill `videos`, `vocabulary` and `questions`.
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
  vocabulary: unknown[];
  questions: unknown[];
}
