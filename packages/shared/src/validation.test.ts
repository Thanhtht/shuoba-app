import { describe, expect, it } from 'vitest';
import {
  ONE_TIME_PASSWORD_ALPHABET,
  isPhoneIdentifier,
  normalizePhone,
  validatePassword,
  validatePhone,
  validateUsername,
} from './validation.ts';

describe('validateUsername (BR-02, BR-02a)', () => {
  it('accepts 3-30 unaccented letters, digits, dot, underscore, dash', () => {
    expect(validateUsername('lan.nguyen')).toEqual({ ok: true, value: 'lan.nguyen' });
    expect(validateUsername('a_b-9')).toEqual({ ok: true, value: 'a_b-9' });
    expect(validateUsername('abc').ok).toBe(true);
    expect(validateUsername('a'.repeat(30)).ok).toBe(true);
  });
  it('lower-cases and trims', () => {
    expect(validateUsername('  Lan.Nguyen ')).toEqual({ ok: true, value: 'lan.nguyen' });
  });
  it.each(['lan nguyen', 'ab', 'a'.repeat(31), 'nguyễn', 'lan@x', '', 'lan/nguyen'])('rejects %j', (name) => {
    expect(validateUsername(name)).toEqual({ ok: false, code: 'USERNAME_INVALID' });
  });
});

describe('validatePhone (E.164)', () => {
  it('turns a Vietnamese local number into +84', () => {
    expect(validatePhone('0912345678')).toEqual({ ok: true, value: '+84912345678' });
    expect(normalizePhone('091 234 5678')).toBe('+84912345678');
    expect(normalizePhone('0912.345.678')).toBe('+84912345678');
  });
  it('keeps international numbers', () => {
    expect(normalizePhone('+886912345678')).toBe('+886912345678');
    expect(normalizePhone('+84912345678')).toBe('+84912345678');
  });
  it.each(['', '12345', '091234567', '09123456789', '+0123456789', 'abc', '+84 91 abc'])('rejects %j', (p) => {
    expect(validatePhone(p)).toEqual({ ok: false, code: 'PHONE_INVALID' });
  });
});

describe('validatePassword (BR-03, BR-04)', () => {
  it('rejects fewer than 6 characters', () => {
    expect(validatePassword('12345')).toEqual({ ok: false, code: 'PASSWORD_TOO_SHORT' });
  });
  it('accepts 6 characters', () => {
    expect(validatePassword('123456')).toEqual({ ok: true, value: '123456' });
  });
  it('rejects the old password', () => {
    expect(validatePassword('Abcd2345', { oldPassword: 'Abcd2345' })).toEqual({
      ok: false,
      code: 'PASSWORD_SAME_AS_OLD',
    });
    expect(validatePassword('Abcd2346', { oldPassword: 'Abcd2345' }).ok).toBe(true);
  });
  it('reports too short before same as old', () => {
    expect(validatePassword('abc', { oldPassword: 'abc' })).toEqual({ ok: false, code: 'PASSWORD_TOO_SHORT' });
  });
});

describe('isPhoneIdentifier (AD-4)', () => {
  it('is true for + or 0 followed only by digits', () => {
    expect(isPhoneIdentifier('0912345678')).toBe(true);
    expect(isPhoneIdentifier('+84912345678')).toBe(true);
  });
  it('is true for a complete phone number typed with separators', () => {
    for (const typed of ['0912 345 678', '0912.345.678', '0912-345-678', '+84 912 345 678', '+886 912 345 678']) {
      expect(isPhoneIdentifier(typed)).toBe(true);
    }
  });
  it('keeps such a value from becoming a username', () => {
    expect(validateUsername('0912.345.678')).toEqual({ ok: false, code: 'USERNAME_INVALID' });
    expect(validateUsername('lan.0912').ok).toBe(true);
  });
  it('is false for usernames', () => {
    expect(isPhoneIdentifier('lan.nguyen')).toBe(false);
    expect(isPhoneIdentifier('0lan')).toBe(false);
    expect(isPhoneIdentifier('9123')).toBe(false);
  });
});

describe('one-time password alphabet', () => {
  it('has no 0, O, 1 or l', () => {
    for (const ch of '0O1l') expect(ONE_TIME_PASSWORD_ALPHABET).not.toContain(ch);
  });
});
