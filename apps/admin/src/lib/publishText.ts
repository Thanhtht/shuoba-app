// The text of the "Đăng bài" dialog, the same on the course page and on the lesson page (E02-REQ-49, 57, 58).
import type { LessonContent } from '@shuoba/lesson-view';
import { fill, vi } from '../i18n/vi.ts';

/** Below this many questions a learner must answer all of them correctly: 80% to pass (E02-REQ-57). */
const ALL_CORRECT_BELOW = 5;

/** Says what publishing means and reminds of words without audio, a missing quiz or a short quiz. */
export function publishText({ vocabulary, questions }: Pick<LessonContent, 'vocabulary' | 'questions'>): string {
  const wordsWithoutAudio = vocabulary.filter((w) => w.audio_status !== 'ready').length;
  const audio = wordsWithoutAudio > 0 ? fill(vi.lessonDetail.publishNoAudio, { n: String(wordsWithoutAudio) }) : '';
  let quiz = '';
  if (questions.length === 0) quiz = vi.lessonDetail.publishNoQuiz;
  else if (questions.length < ALL_CORRECT_BELOW) quiz = fill(vi.lessonDetail.publishFewQuestions, { n: String(questions.length) });
  return vi.courseDetail.publishBody + audio + quiz;
}
