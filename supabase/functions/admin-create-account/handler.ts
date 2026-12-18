// admin-create-account: only admins create accounts (BR-01). Learners get an enrollment on the cohort's end date.
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';
import { generateOneTimePassword } from '../_shared/one-time-password.ts';
import { validatePhone, validateUsername } from '../../../packages/shared/src/validation.ts';

export interface CohortRecord {
  id: string;
  center_id: string;
  course_id: string;
  end_date: string;
  status: 'active' | 'hidden';
}

export interface NewAccount {
  id: string;
  center_id: string;
  role: 'learner' | 'admin';
  full_name: string;
  username: string;
  phone: string | null;
  created_by: string;
  cohort_id: string | null;
  one_time_password: string;
}

/** Thrown by `createAccount` when a unique rule of the database fires. */
export class DuplicateAccountError extends Error {
  constructor(public readonly field: 'username' | 'phone') {
    super(`duplicate ${field}`);
  }
}

export interface CreateAccountDeps {
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  newId(): string;
  findCohort(cohortId: string): Promise<CohortRecord | null>;
  usernameExists(username: string): Promise<boolean>;
  phoneExists(phone: string): Promise<boolean>;
  /**
   * Creates the auth user (internal email, one-time password, role and center in app metadata), then the account,
   * the enrollment (learners) and the `account_created` audit row in one database transaction.
   * Removes the auth user again when the records fail. Throws DuplicateAccountError on a unique violation.
   */
  createAccount(account: NewAccount): Promise<void>;
  generateOneTimePassword?: () => string;
}

export async function handleCreateAccount(req: Request, deps: CreateAccountDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');

  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');
  const body = await readJsonObject(req);
  if (!body) return errorResponse('BAD_REQUEST');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');

    const role = body.role;
    if (role !== 'learner' && role !== 'admin') return errorResponse('BAD_REQUEST');
    if (role === 'admin' && caller.role !== 'super_admin') return errorResponse('FORBIDDEN'); // AD-19

    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    if (!fullName) return errorResponse('FULL_NAME_REQUIRED');

    const username = validateUsername(typeof body.username === 'string' ? body.username : '');
    if (!username.ok) return errorResponse(username.code);

    const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
    let phone: string | null = null;
    if (rawPhone || role === 'learner') {
      const checked = validatePhone(rawPhone);
      if (!checked.ok) return errorResponse(checked.code);
      phone = checked.value;
    }

    let cohortId: string | null = null;
    if (role === 'learner') {
      if (typeof body.cohort_id !== 'string' || body.cohort_id === '') return errorResponse('BAD_REQUEST');
      const cohort = await deps.findCohort(body.cohort_id);
      // Another center's cohort looks the same as a missing one (AD-17).
      if (!cohort || cohort.center_id !== caller.center_id || cohort.status !== 'active') {
        return errorResponse('NOT_FOUND');
      }
      cohortId = cohort.id;
    }

    if (await deps.usernameExists(username.value)) return errorResponse('USERNAME_TAKEN');
    if (phone && (await deps.phoneExists(phone))) return errorResponse('PHONE_TAKEN');

    const accountId = deps.newId();
    const oneTimePassword = (deps.generateOneTimePassword ?? generateOneTimePassword)();
    try {
      await deps.createAccount({
        id: accountId,
        center_id: caller.center_id,
        role,
        full_name: fullName,
        username: username.value,
        phone,
        created_by: caller.id,
        cohort_id: cohortId,
        one_time_password: oneTimePassword,
      });
    } catch (error) {
      if (error instanceof DuplicateAccountError) {
        return errorResponse(error.field === 'username' ? 'USERNAME_TAKEN' : 'PHONE_TAKEN');
      }
      throw error;
    }

    logEvent('admin-create-account.succeeded', { account_id: accountId, role, created_by: caller.id });
    // The one-time password appears only in this response (BR-05, AD-20).
    return jsonResponse(200, {
      account_id: accountId,
      username: username.value,
      phone,
      one_time_password: oneTimePassword,
    });
  } catch (error) {
    logEvent('admin-create-account.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
