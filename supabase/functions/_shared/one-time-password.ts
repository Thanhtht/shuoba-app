import {
  ONE_TIME_PASSWORD_ALPHABET,
  ONE_TIME_PASSWORD_LENGTH,
} from '../../../packages/shared/src/validation.ts';

/**
 * Makes a one-time password: 8 characters without 0, O, 1 or l (BR-03, AD-20).
 * Uses rejection sampling over crypto random bytes, so every character is equally likely.
 */
export function generateOneTimePassword(
  randomBytes: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n)),
): string {
  const alphabet = ONE_TIME_PASSWORD_ALPHABET;
  const limit = 256 - (256 % alphabet.length);
  let out = '';
  while (out.length < ONE_TIME_PASSWORD_LENGTH) {
    for (const byte of randomBytes(16)) {
      if (byte < limit && out.length < ONE_TIME_PASSWORD_LENGTH) out += alphabet[byte % alphabet.length];
    }
  }
  return out;
}
