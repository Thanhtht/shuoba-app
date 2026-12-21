// Real Supabase wiring for the Edge Functions (Deno runtime). Not imported by unit tests.
// Secrets come from the function environment only (AD-3): the service role key never leaves this runtime.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { AccountRecord } from './accounts.ts';
import { internalEmail } from './accounts.ts';

declare const Deno: { env: { get(name: string): string | undefined } };

function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

/** Service-role client: bypasses row-level security. Only for code that has already checked the caller. */
export function serviceClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), noSession);
}

/** Anon client without stored session, used to sign in with a password. */
export function anonClient(): SupabaseClient {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), noSession);
}

const ACCOUNT_COLUMNS = 'id, center_id, role, status, must_set_password, device_limit';

export async function findAccountBy(
  db: SupabaseClient,
  column: 'username' | 'phone' | 'id',
  value: string,
): Promise<AccountRecord | null> {
  const { data, error } = await db.from('accounts').select(ACCOUNT_COLUMNS).eq(column, value).maybeSingle();
  if (error) throw new Error(`accounts lookup failed: ${error.code ?? 'unknown'}`);
  return (data as AccountRecord | null) ?? null;
}

/** Signs in with the internal email; the new session is returned so the caller can keep or end it. */
export async function signInWithPassword(email: string, password: string) {
  const { data, error } = await anonClient().auth.signInWithPassword({ email, password });
  if (error || !data.session) return null;
  const { access_token, refresh_token, expires_at } = data.session;
  return { access_token, refresh_token, expires_at: expires_at ?? 0 };
}

export async function endSession(db: SupabaseClient, accessToken: string): Promise<void> {
  // 'local' ends only the session that belongs to this token.
  await db.auth.admin.signOut(accessToken, 'local');
}

/**
 * Validates the caller's token with Supabase Auth, checks the session is still active
 * (`is_session_active()` also applies the 7-day idle rule for admins), and loads the account.
 */
export async function authenticateCaller(db: SupabaseClient, accessToken: string): Promise<AccountRecord | null> {
  const { data, error } = await db.auth.getUser(accessToken);
  if (error || !data.user) return null;
  const asCaller = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    ...noSession,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
  const active = await asCaller.rpc('is_session_active');
  if (active.error || active.data !== true) return null;
  return findAccountBy(db, 'id', data.user.id);
}

export { internalEmail };
