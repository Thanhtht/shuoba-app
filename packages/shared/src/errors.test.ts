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
  it('E01-REQ-42: the session-ended text names the other phone and the way back', () => {
    expect(ERROR_MESSAGES_VI.SESSION_ENDED).toBe(
      'Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn.',
    );
  });
});
