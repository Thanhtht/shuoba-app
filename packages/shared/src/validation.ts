// Validation rules used by both apps and the Edge Functions (BR-02, BR-02a, BR-03).
// The username rule is repeated once in the database (accounts_username_format check).
import type { ErrorCode } from './errors.ts';

export const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
export const PASSWORD_MIN_LENGTH = 6;
/** One-time passwords have 8 characters and never contain 0, O, 1 or l (BR-03). */
export const ONE_TIME_PASSWORD_LENGTH = 8;
export const ONE_TIME_PASSWORD_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

export type Validation<T> = { ok: true; value: T } | { ok: false; code: ErrorCode };

/** Usernames are stored lower case; input is trimmed and lower-cased first (BR-02: `Lan.Nguyen` equals `lan.nguyen`). */
export function normalizeUsername(input: string): string {
  return input.trim().toLowerCase();
}

export function validateUsername(input: string): Validation<string> {
  const value = normalizeUsername(input);
  // A username that reads as a phone number could never sign in: `auth-login` would look it up as a phone.
  return USERNAME_PATTERN.test(value) && !isPhoneIdentifier(value)
    ? { ok: true, value }
    : { ok: false, code: 'USERNAME_INVALID' };
}

/**
 * Normalizes a phone number to E.164.
 * Accepts Vietnamese local numbers (`0912345678` becomes `+84912345678`) and any international
 * number that already starts with `+` (for example `+886...`). Spaces, dots, dashes and brackets are ignored.
 */
export function normalizePhone(input: string): string | null {
  const compact = input.trim().replace(/[\s.\-()]/g, '');
  if (/^0\d{9}$/.test(compact)) return `+84${compact.slice(1)}`;
  if (/^\+[1-9]\d{7,14}$/.test(compact)) return compact;
  return null;
}

export function validatePhone(input: string): Validation<string> {
  const value = normalizePhone(input);
  return value ? { ok: true, value } : { ok: false, code: 'PHONE_INVALID' };
}

/** BR-03 (6+ characters) and BR-04 (not the old password). Pass `oldPassword` to apply the second rule. */
export function validatePassword(input: string, options: { oldPassword?: string } = {}): Validation<string> {
  if ([...input].length < PASSWORD_MIN_LENGTH) return { ok: false, code: 'PASSWORD_TOO_SHORT' };
  if (options.oldPassword !== undefined && input === options.oldPassword) {
    return { ok: false, code: 'PASSWORD_SAME_AS_OLD' };
  }
  return { ok: true, value: input };
}

/**
 * `auth-login` treats an identifier as a phone number when it starts with `+` or `0`
 * and holds only digits after that (AD-4), or when it is a complete phone number typed with
 * spaces, dots, dashes or brackets (`0912 345 678`), as account creation accepts it.
 */
export function isPhoneIdentifier(identifier: string): boolean {
  return /^[+0]\d+$/.test(identifier.trim()) || normalizePhone(identifier) !== null;
}
