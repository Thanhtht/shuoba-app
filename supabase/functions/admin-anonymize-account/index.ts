import { handleAnonymize, type TargetAccount } from './handler.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleAnonymize(req, {
    authenticate: (token) => authenticateCaller(db, token),
    async findTarget(accountId) {
      const { data, error } = await db
        .from('accounts')
        .select('id, center_id, role, status, must_set_password, device_limit, username')
        .eq('id', accountId)
        .maybeSingle();
      if (error) return null;
      return data as TargetAccount | null;
    },
    async anonymize(targetId, actorId) {
      const records = await db.rpc('anonymize_account_records', { p_target_id: targetId, p_actor_id: actorId });
      if (records.error || typeof records.data !== 'string') throw new Error('anonymize records failed');
      // The login can never work again: random email and password, and a very long ban.
      const randomPassword = crypto.randomUUID() + crypto.randomUUID();
      const updated = await db.auth.admin.updateUserById(targetId, {
        email: `${crypto.randomUUID()}@login.shuoba.invalid`,
        password: randomPassword,
        ban_duration: '876000h',
      });
      if (updated.error) throw new Error('auth user update failed');
      return records.data;
    },
  }),
);
