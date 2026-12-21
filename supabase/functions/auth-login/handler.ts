// auth-login: login by username or phone for both apps (AD-4, AD-25). Called without a token.
// Also: lockout after 10 failures in 15 minutes (E01-REQ-07) and the learner device limit (E01-REQ-10, INV-1).
import { errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { internalEmail, isAdminRole, type AccountRecord } from '../_shared/accounts.ts';
import { isPhoneIdentifier, normalizePhone, normalizeUsername } from '../../../packages/shared/src/validation.ts';

export interface SignedInSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
}

export interface AuthLoginDeps {
  findAccountByUsername(username: string): Promise<AccountRecord | null>;
  findAccountByPhone(phone: string): Promise<AccountRecord | null>;
  /** Signs in against Supabase Auth with the internal email. Returns null when the password is wrong. */
  signIn(email: string, password: string): Promise<SignedInSession | null>;
  /** Ends the session that `signIn` just opened. */
  endSession(accessToken: string): Promise<void>;
  /** Seconds the identifier is still refused, or 0 (E01-REQ-07). `identifier` is normalized. */
  lockoutSecondsLeft(identifier: string): Promise<number>;
  /** Records one attempt for the lockout count. `identifier` is normalized. */
  recordAttempt(identifier: string, succeeded: boolean): Promise<void>;
  /** Deletes the account's oldest sessions so only `keep` remain (E01-REQ-10). */
  endOldestSessions(accountId: string, keep: number): Promise<void>;
}

export async function handleAuthLogin(req: Request, deps: AuthLoginDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');

  const body = await readJsonObject(req);
  const identifier = body?.identifier;
  const password = body?.password;
  const app = body?.app;
  if (
    typeof identifier !== 'string' ||
    typeof password !== 'string' ||
    (app !== 'learner' && app !== 'admin') ||
    identifier.trim() === '' ||
    password === ''
  ) {
    return errorResponse('BAD_REQUEST');
  }

  try {
    const key = normalizeIdentifier(identifier);
    // E01-REQ-07: a refused attempt is not recorded, so the pause never grows.
    const lockedFor = await deps.lockoutSecondsLeft(key);
    if (lockedFor > 0) return errorResponse('LOCKED_OUT', { retry_after_seconds: lockedFor });

    const account = await findAccount(deps, identifier);
    const session = account ? await deps.signIn(internalEmail(account.id), password) : null;
    if (!account || !session) {
      await deps.recordAttempt(key, false);
      return errorResponse('INVALID_CREDENTIALS');
    }

    // AD-25: status errors come only after the password matched, so they do not reveal that an identifier exists.
    if (account.status !== 'active') {
      await deps.endSession(session.access_token);
      return errorResponse('ACCOUNT_LOCKED');
    }
    const roleMatchesApp = app === 'admin' ? isAdminRole(account.role) : account.role === 'learner';
    if (!roleMatchesApp) {
      await deps.endSession(session.access_token); // INV-3
      return errorResponse('WRONG_APP');
    }

    // Only a fully accepted login resets the failure count, so an early failure cannot leave a session behind.
    await deps.recordAttempt(key, true);

    // INV-1: a learner signing in on a new phone ends the oldest sessions above the device limit.
    if (account.role === 'learner') await deps.endOldestSessions(account.id, Math.max(1, account.device_limit));

    logEvent('auth-login.succeeded', { account_id: account.id, app });
    return jsonResponse(200, {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
      expires_at: session.expires_at,
      must_set_password: account.must_set_password,
    });
  } catch (error) {
    logEvent('auth-login.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}

async function findAccount(deps: AuthLoginDeps, identifier: string): Promise<AccountRecord | null> {
  if (isPhoneIdentifier(identifier)) {
    const phone = normalizePhone(identifier);
    return phone ? deps.findAccountByPhone(phone) : null;
  }
  return deps.findAccountByUsername(normalizeUsername(identifier));
}

/** The key of the failed-login count: a phone as `+84…`, otherwise the lower-case username. */
function normalizeIdentifier(identifier: string): string {
  if (isPhoneIdentifier(identifier)) return normalizePhone(identifier) ?? identifier.trim();
  return normalizeUsername(identifier);
}
