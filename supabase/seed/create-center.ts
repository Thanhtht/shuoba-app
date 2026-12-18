// Creates one center and its first super_admin (arch-epic migration step 7: a script, not a migration).
// The ShuoBa team runs it; there is no screen for it.
//
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... pnpm --filter @shuoba/supabase seed -- \
//     --center-name "ShuoBa" --full-name "Họ tên" --username ten.dang.nhap --phone 0912345678
//
// The service role key is read from the environment and never written anywhere. The one-time password is printed once.
import { createClient } from '@supabase/supabase-js';
import { generateOneTimePassword } from '../functions/_shared/one-time-password.ts';
import { internalEmail } from '../functions/_shared/accounts.ts';
import { parseSeedArgs } from './args.ts';

async function main(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the environment.');
  const args = parseSeedArgs(process.argv.slice(2).filter((a) => a !== '--' ));
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const center = await db.from('centers').insert({ name: args.centerName }).select('id').single();
  if (center.error || !center.data) throw new Error(`Could not create the center: ${center.error?.message}`);

  const accountId = crypto.randomUUID();
  const oneTimePassword = generateOneTimePassword();
  const user = await db.auth.admin.createUser({
    id: accountId,
    email: internalEmail(accountId),
    password: oneTimePassword,
    email_confirm: true,
    app_metadata: { role: 'super_admin', center_id: center.data.id },
  } as Parameters<typeof db.auth.admin.createUser>[0]);
  if (user.error) throw new Error('Could not create the auth user.');

  const account = await db.from('accounts').insert({
    id: accountId,
    center_id: center.data.id,
    role: 'super_admin',
    full_name: args.fullName,
    username: args.username,
    phone: args.phone,
    must_set_password: true,
    created_via: 'admin',
  });
  if (account.error) {
    await db.auth.admin.deleteUser(accountId);
    throw new Error(`Could not create the account: ${account.error.message}`);
  }

  console.log(`Center "${args.centerName}" created (id ${center.data.id}).`);
  console.log(`Super admin: ${args.username}`);
  console.log(`One-time password (shown once, copy it now): ${oneTimePassword}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
