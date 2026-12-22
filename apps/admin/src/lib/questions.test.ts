import { describe, expect, it } from 'vitest';
import { normalizeAnswer, validateQuestion } from './questions.ts';

describe('validateQuestion (E02-REQ-54)', () => {
  it('accepts a question with 2 to 4 different answers and a correct one', () => {
    expect(validateQuestion({ text: 'Câu?', answers: ['A', 'B'], correctIndex: 1 })).toBeNull();
    expect(validateQuestion({ text: 'Câu?', answers: ['A', 'B', 'C', 'D'], correctIndex: 0 })).toBeNull();
  });

  it('refuses an empty question text', () => {
    expect(validateQuestion({ text: '  ', answers: ['A', 'B'], correctIndex: 0 })?.text).toBe('missing');
  });

  it('marks empty answers', () => {
    expect(validateQuestion({ text: 'Câu?', answers: ['A', ' '], correctIndex: 0 })?.answers).toEqual([undefined, 'missing']);
  });

  it('marks an answer that equals an earlier one, ignoring case and spaces', () => {
    expect(validateQuestion({ text: 'Câu?', answers: ['Tổ trưởng', 'x', '  tổ   TRƯỞNG'], correctIndex: 0 })?.answers).toEqual([undefined, undefined, 'repeated']);
    expect(normalizeAnswer('  Ab   Cd ')).toBe('ab cd');
  });

  it('needs a correct answer inside the list', () => {
    expect(validateQuestion({ text: 'Câu?', answers: ['A', 'B'], correctIndex: null })?.correct).toBe('missing');
    expect(validateQuestion({ text: 'Câu?', answers: ['A', 'B'], correctIndex: 2 })?.correct).toBe('missing');
  });
});
