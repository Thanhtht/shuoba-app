import { describe, expect, it } from 'vitest';
import { generateOneTimePassword } from './one-time-password.ts';

describe('generateOneTimePassword (BR-03, AD-20)', () => {
  it('has 8 characters and never 0, O, 1 or l', () => {
    for (let i = 0; i < 500; i++) {
      const pw = generateOneTimePassword();
      expect(pw).toHaveLength(8);
      expect(pw).not.toMatch(/[0O1l]/);
    }
  });
  it('skips biased bytes and is deterministic for given bytes', () => {
    const bytes = Uint8Array.from([255, 254, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const pw = generateOneTimePassword(() => bytes);
    expect(pw).toHaveLength(8);
    expect(pw.startsWith('ABCDEFGH')).toBe(true);
  });
  it('differs between calls', () => {
    expect(generateOneTimePassword()).not.toBe(generateOneTimePassword());
  });
});
