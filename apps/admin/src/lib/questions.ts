// Checks of one question before it is sent (E02-REQ-54). The server checks again and decides; these checks only give
// the teacher a message next to the field instead of a general error.
export const MIN_ANSWERS = 2;
export const MAX_ANSWERS = 4;

export interface QuestionDraft {
  text: string;
  answers: string[];
  /** Index of the correct answer in `answers`, or null while none is chosen. */
  correctIndex: number | null;
}

export interface QuestionErrors {
  text?: 'missing';
  /** Per answer: `missing` for an empty one, `repeated` for one that equals an earlier answer. */
  answers: ('missing' | 'repeated' | undefined)[];
  correct?: 'missing';
}

/** Same answer text for the comparison: spaces trimmed and squeezed, letter case ignored (matches the server rule). */
export function normalizeAnswer(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function validateQuestion(draft: QuestionDraft): QuestionErrors | null {
  const errors: QuestionErrors = { answers: [] };
  let bad = false;
  if (!draft.text.trim()) {
    errors.text = 'missing';
    bad = true;
  }
  const seen = new Set<string>();
  draft.answers.forEach((answer, i) => {
    const key = normalizeAnswer(answer);
    if (!key) {
      errors.answers[i] = 'missing';
      bad = true;
    } else if (seen.has(key)) {
      errors.answers[i] = 'repeated';
      bad = true;
    } else {
      seen.add(key);
    }
  });
  if (draft.correctIndex === null || draft.correctIndex < 0 || draft.correctIndex >= draft.answers.length) {
    errors.correct = 'missing';
    bad = true;
  }
  return bad ? errors : null;
}
