import { describe, expect, it } from 'vitest';
import { parseSeedArgs } from './args.ts';

const base = ['--center-name', 'ShuoBa', '--full-name', 'Cô Hà', '--username', 'Co.Ha', '--phone', '0911111111'];

describe('parseSeedArgs', () => {
  it('normalizes username and phone', () => {
    expect(parseSeedArgs(base)).toEqual({
      centerName: 'ShuoBa',
      fullName: 'Cô Hà',
      username: 'co.ha',
      phone: '+84911111111',
    });
  });
  it('rejects missing and invalid values', () => {
    expect(() => parseSeedArgs(base.slice(2))).toThrow('Missing --center-name');
    expect(() => parseSeedArgs([...base.slice(0, 5), 'bad name', ...base.slice(6)])).toThrow('Invalid --username');
    expect(() => parseSeedArgs([...base.slice(0, 7), '123'])).toThrow('Invalid --phone');
  });
});
