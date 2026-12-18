// account-set-password: a signed-in account replaces its one-time password with a personal one (BR-03, BR-04).
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { internalEmail, type AccountRecord } from '../_shared/accounts.ts';
import { validatePassword } from '../../../packages/shared/src/validation.ts';

export interface SetPasswordDeps {
  /** Checks the token (valid, session still active) and returns the caller's account, or null. */
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  /** True when the password is right for that internal email. Must not leave a session open. */
  verifyPassword(email: string, password: string): Promise<boolean>;
  /** Sets the new password in Supabase Auth and clears `must_set_password`. */
  setPassword(accountId: string, newPassword: string): Promise<void>;
}

export async function handleSetPassword(req: Request, deps: SetPasswordDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');

  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');
  const body = await readJsonObject(req);
  const current = body?.current_password;
  const next = body?.new_password;
  if (typeof current !== 'string' || typeof next !== 'string') return errorResponse('BAD_REQUEST');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active') return errorResponse('FORBIDDEN');

    const strength = validatePassword(next);
    if (!strength.ok) return errorResponse(strength.code);

    if (!(await deps.verifyPassword(internalEmail(caller.id), current))) return errorResponse('INVALID_CREDENTIALS');

    const rule = validatePassword(next, { oldPassword: current });
    if (!rule.ok) return errorResponse(rule.code);

    await deps.setPassword(caller.id, next);
    logEvent('account-set-password.succeeded', { account_id: caller.id });
    return jsonResponse(200, { ok: true });
  } catch (error) {
    logEvent('account-set-password.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
