import { handleAuthLogin } from './handler.ts';
import { endSession, findAccountBy, serviceClient, signInWithPassword } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleAuthLogin(req, {
    findAccountByUsername: (username) => findAccountBy(db, 'username', username),
    findAccountByPhone: (phone) => findAccountBy(db, 'phone', phone),
    signIn: signInWithPassword,
    endSession: (accessToken) => endSession(db, accessToken),
    async lockoutSecondsLeft(identifier) {
      const { data, error } = await db.rpc('login_lockout_seconds', { p_identifier: identifier });
      if (error) throw new Error(`lockout check failed: ${error.code ?? 'unknown'}`);
      return typeof data === 'number' ? data : 0;
    },
    async recordAttempt(identifier, succeeded) {
      const { error } = await db.rpc('record_login_attempt', { p_identifier: identifier, p_succeeded: succeeded });
      if (error) throw new Error(`attempt log failed: ${error.code ?? 'unknown'}`);
    },
    async endOldestSessions(accountId, keep) {
      const { error } = await db.rpc('end_oldest_sessions', { p_account_id: accountId, p_keep: keep });
      if (error) throw new Error(`device limit failed: ${error.code ?? 'unknown'}`);
    },
  }),
);
