// admin-anonymize-account: erases a learner's name, phone and login on request and keeps the learning records
// (E01-REQ-35, AD-18). The teacher confirms by typing the username.
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';

export interface TargetAccount extends AccountRecord {
  username: string;
}

export interface AnonymizeDeps {
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  findTarget(accountId: string): Promise<TargetAccount | null>;
  /**
   * One database transaction erases name, phone and login, ends the sessions and logs `account_anonymized`; then the
   * auth user is banned and its email and password are replaced with random values. Returns the anonymous label.
   */
  anonymize(targetId: string, actorId: string): Promise<string>;
}

export async function handleAnonymize(req: Request, deps: AnonymizeDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');

  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');
  const body = await readJsonObject(req);
  const accountId = body?.account_id;
  const confirm = body?.confirm_username;
  if (typeof accountId !== 'string' || accountId === '' || typeof confirm !== 'string') return errorResponse('BAD_REQUEST');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');

    const target = await deps.findTarget(accountId);
    if (!target || target.center_id !== caller.center_id || target.status === 'anonymized') return errorResponse('NOT_FOUND');
    if (target.id === caller.id) return errorResponse('FORBIDDEN');
    if (target.role !== 'learner' && caller.role !== 'super_admin') return errorResponse('FORBIDDEN'); // AD-19
    if (confirm.trim().toLowerCase() !== target.username.toLowerCase()) return errorResponse('CONFIRMATION_MISMATCH');

    const label = await deps.anonymize(target.id, caller.id);
    logEvent('admin-anonymize-account.succeeded', { account_id: target.id, anonymized_by: caller.id });
    return jsonResponse(200, { ok: true, anonymous_label: label });
  } catch (error) {
    logEvent('admin-anonymize-account.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
