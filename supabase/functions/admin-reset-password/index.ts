import { handleResetPassword, type TargetAccount } from './handler.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleResetPassword(req, {
    authenticate: (token) => authenticateCaller(db, token),
    async findTarget(accountId) {
      const { data, error } = await db
        .from('accounts')
        .select('id, center_id, role, status, must_set_password, device_limit, username, phone')
        .eq('id', accountId)
        .maybeSingle();
      if (error) return null; // for example a malformed id: same as not found
      return data as TargetAccount | null;
    },
    async resetPassword(targetId, actorId, newPassword) {
      const updated = await db.auth.admin.updateUserById(targetId, { password: newPassword });
      if (updated.error) throw new Error('password update failed');
      const records = await db.rpc('reset_password_records', { p_target_id: targetId, p_actor_id: actorId });
      if (records.error) throw new Error(`reset records failed: ${records.error.code ?? 'unknown'}`);
    },
  }),
);
