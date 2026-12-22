// Gives a super_admin who forgot the password a new one-time password (arch-epic: a repo script, not a screen).
//
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SUPER_ADMIN_USERNAME=ten.dang.nhap \
//     pnpm --filter @shuoba/supabase reset-super-admin
//
// Ends every session of the account, writes a `password_reset` audit row, and forces a personal password at next login.
import { createClient } from '@supabase/supabase-js';
import { normalizeUsername } from '../../packages/shared/src/validation.ts';
import { chooseOneTimePassword } from './one-time-password-source.ts';

async function main(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const username = normalizeUsername(process.env.SUPER_ADMIN_USERNAME ?? '');
  if (!url || !serviceKey || !username) {
    throw new Error('Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPER_ADMIN_USERNAME in the environment.');
  }
  const choice = chooseOneTimePassword(process.env);
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const account = await db.from('accounts').select('id, role').eq('username', username).maybeSingle();
  if (account.error) throw new Error(`Could not read the account: ${account.error.message}`);
  if (account.data?.role !== 'super_admin') throw new Error('No super_admin has this username.');
  const id = account.data.id as string;

  const updated = await db.auth.admin.updateUserById(id, { password: choice.password });
  if (updated.error) throw new Error('Could not set the new password.');
  // The account is its own actor: no other admin asked for this reset.
  const records = await db.rpc('reset_password_records', { p_target_id: id, p_actor_id: id });
  if (records.error) throw new Error(`Password set, but the reset records failed: ${records.error.message}. Run the script again.`);

  console.log('Password reset. The super_admin must set a personal password at the next login.');
  console.log(choice.message);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
