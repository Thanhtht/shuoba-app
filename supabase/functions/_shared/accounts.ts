export type AccountRole = 'learner' | 'admin' | 'super_admin';
export type AccountStatus = 'active' | 'locked' | 'anonymized';

/** The account facts the Edge Functions need. Never holds a password or hash (BR-05). */
export interface AccountRecord {
  id: string;
  center_id: string;
  role: AccountRole;
  status: AccountStatus;
  must_set_password: boolean;
  /** How many phones may be signed in at once (INV-1); learners only. */
  device_limit: number;
}

/** Supabase Auth has no username login: each auth user gets an internal email made from the account id (AD-4). */
export function internalEmail(accountId: string): string {
  return `${accountId}@login.shuoba.invalid`;
}

export function isAdminRole(role: AccountRole): boolean {
  return role === 'admin' || role === 'super_admin';
}
