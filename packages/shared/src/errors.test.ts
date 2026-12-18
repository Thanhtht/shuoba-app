import { describe, expect, it } from 'vitest';
import { ERROR_CODES, ERROR_MESSAGES_VI, isErrorCode, makeError } from './errors.ts';

describe('errors', () => {
  it('has a Vietnamese message for every code', () => {
    for (const code of ERROR_CODES) expect(ERROR_MESSAGES_VI[code].length).toBeGreaterThan(0);
  });
  it('uses the epic-fixed texts', () => {
    expect(makeError('INVALID_CREDENTIALS').message).toBe('Sai tên đăng nhập hoặc mật khẩu');
    expect(makeError('ACCOUNT_LOCKED').message).toBe('Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên.');
  });
  it('builds { code, message }', () => {
    expect(makeError('FORBIDDEN')).toEqual({ code: 'FORBIDDEN', message: ERROR_MESSAGES_VI.FORBIDDEN });
  });
  it('recognizes codes', () => {
    expect(isErrorCode('USERNAME_TAKEN')).toBe(true);
    expect(isErrorCode('nope')).toBe(false);
  });
});
