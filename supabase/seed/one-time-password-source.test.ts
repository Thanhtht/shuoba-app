import { describe, expect, it } from 'vitest';
import { chooseOneTimePassword } from './one-time-password-source.ts';

describe('chooseOneTimePassword', () => {
  it('uses the given password and keeps it out of the message', () => {
    const choice = chooseOneTimePassword({ GITHUB_ACTIONS: 'true', SUPER_ADMIN_ONE_TIME_PASSWORD: 'Tam-thoi-88' });
    expect(choice.password).toBe('Tam-thoi-88');
    expect(choice.message).not.toContain('Tam-thoi-88');
  });
  it('refuses to generate and print a password in GitHub Actions', () => {
    expect(() => chooseOneTimePassword({ GITHUB_ACTIONS: 'true' })).toThrow('SUPER_ADMIN_ONE_TIME_PASSWORD');
    // A missing secret arrives as an empty string.
    expect(() => chooseOneTimePassword({ GITHUB_ACTIONS: 'true', SUPER_ADMIN_ONE_TIME_PASSWORD: '' })).toThrow();
  });
  it('refuses a short password', () => {
    expect(() => chooseOneTimePassword({ SUPER_ADMIN_ONE_TIME_PASSWORD: 'abc' })).toThrow('at least 8');
  });
  it('generates and prints one on a local terminal', () => {
    const choice = chooseOneTimePassword({});
    expect(choice.password).toHaveLength(8);
    expect(choice.message).toContain(choice.password);
  });
});
