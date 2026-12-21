// admin-reset-password: a teacher issues a new one-time password for a learner (E01-REQ-32); a super_admin may do
// the same for an admin account (E01-REQ-44, AD-19). The password is shown once and only its hash is stored (BR-05).
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';
import { generateOneTimePassword } from '../_shared/one-time-password.ts';

export interface TargetAccount extends AccountRecord {
  username: string;
  phone: string | null;
}

export interface ResetPasswordDeps {
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  /** The account with this id, or null. */
  findTarget(accountId: string): Promise<TargetAccount | null>;
  /**
   * Sets the new password in Supabase Auth, then (one database transaction) marks the account as must-set-password,
   * ends all its sessions and writes the `password_reset` audit row.
   */
  resetPassword(targetId: string, actorId: string, newPassword: string): Promise<void>;
  generateOneTimePassword?: () => string;
}

export async function handleResetPassword(req: Request, deps: ResetPasswordDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');

  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');
  const body = await readJsonObject(req);
  const accountId = body?.account_id;
  if (typeof accountId !== 'string' || accountId === '') return errorResponse('BAD_REQUEST');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');

    const target = await deps.findTarget(accountId);
    // Another center's account looks the same as a missing one (AD-17).
    if (!target || target.center_id !== caller.center_id || target.status === 'anonymized') return errorResponse('NOT_FOUND');
    if (target.id === caller.id) return errorResponse('FORBIDDEN'); // own password: the change-password screen
    if (target.role !== 'learner' && caller.role !== 'super_admin') return errorResponse('FORBIDDEN'); // AD-19

    const oneTimePassword = (deps.generateOneTimePassword ?? generateOneTimePassword)();
    await deps.resetPassword(target.id, caller.id, oneTimePassword);
    logEvent('admin-reset-password.succeeded', { account_id: target.id, reset_by: caller.id });
    return jsonResponse(200, { username: target.username, phone: target.phone, one_time_password: oneTimePassword });
  } catch (error) {
    logEvent('admin-reset-password.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
