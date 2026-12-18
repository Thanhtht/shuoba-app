import { handleSetPassword } from './handler.ts';
import { authenticateCaller, endSession, serviceClient, signInWithPassword } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleSetPassword(req, {
    authenticate: (token) => authenticateCaller(db, token),
    async verifyPassword(email, password) {
      const session = await signInWithPassword(email, password);
      if (!session) return false;
      await endSession(db, session.access_token); // the check must not leave a second session behind
      return true;
    },
    async setPassword(accountId, newPassword) {
      const updated = await db.auth.admin.updateUserById(accountId, { password: newPassword });
      if (updated.error) throw new Error('password update failed');
      const flag = await db.from('accounts').update({ must_set_password: false }).eq('id', accountId);
      if (flag.error) throw new Error('flag update failed');
    },
  }),
);
