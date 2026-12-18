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
  }),
);
