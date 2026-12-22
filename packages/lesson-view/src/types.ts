// The shape of `get_lesson_content()` (arch-epic AD-26, AD-29). The same object feeds the admin preview and the learner
// app. It never holds a correct answer. Later stories fill `videos`, `vocabulary` and `questions`.
import type { NotesDoc } from './notes.ts';

export type LessonStatus = 'draft' | 'published' | 'hidden';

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
  videos: unknown[];
  vocabulary: unknown[];
  questions: unknown[];
}
