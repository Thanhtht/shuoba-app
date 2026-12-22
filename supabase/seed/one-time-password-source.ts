import { generateOneTimePassword } from '../functions/_shared/one-time-password.ts';
import { ONE_TIME_PASSWORD_LENGTH } from '../../packages/shared/src/validation.ts';

export interface OneTimePasswordChoice {
  password: string;
  /** What the script may print. Holds the password only when the script made it on a private terminal. */
  message: string;
}

/**
 * Takes the one-time password from `SUPER_ADMIN_ONE_TIME_PASSWORD`, or generates one to print on a local terminal.
 * GitHub Actions logs can be public, so there the password must come from a secret and is never printed.
 */
export function chooseOneTimePassword(env: Record<string, string | undefined>): OneTimePasswordChoice {
  const given = env.SUPER_ADMIN_ONE_TIME_PASSWORD;
  if (given) {
    if (given.length < ONE_TIME_PASSWORD_LENGTH) {
      throw new Error(`SUPER_ADMIN_ONE_TIME_PASSWORD must have at least ${ONE_TIME_PASSWORD_LENGTH} characters.`);
    }
    return { password: given, message: 'One-time password: the value of SUPER_ADMIN_ONE_TIME_PASSWORD.' };
  }
  if (env.GITHUB_ACTIONS === 'true') {
    throw new Error('Set the repository secret SUPER_ADMIN_ONE_TIME_PASSWORD: a password must not be printed in a job log.');
  }
  const password = generateOneTimePassword();
  return { password, message: `One-time password (shown once, copy it now): ${password}` };
}
