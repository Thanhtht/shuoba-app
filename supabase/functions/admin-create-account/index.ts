import { DuplicateAccountError, handleCreateAccount, type CohortRecord } from './handler.ts';
import { internalEmail } from '../_shared/accounts.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleCreateAccount(req, {
    authenticate: (token) => authenticateCaller(db, token),
    newId: () => crypto.randomUUID(),
    async findCohort(cohortId) {
      const { data, error } = await db
        .from('cohorts')
        .select('id, center_id, course_id, end_date, status')
        .eq('id', cohortId)
        .maybeSingle();
      if (error) return null; // for example a malformed id: same as not found
      return data as CohortRecord | null;
    },
    async usernameExists(username) {
      const { count, error } = await db.from('accounts').select('id', { count: 'exact', head: true }).eq('username', username);
      if (error) throw new Error('username lookup failed');
      return (count ?? 0) > 0;
    },
    async phoneExists(phone) {
      const { count, error } = await db.from('accounts').select('id', { count: 'exact', head: true }).eq('phone', phone);
      if (error) throw new Error('phone lookup failed');
      return (count ?? 0) > 0;
    },
    async createAccount(account) {
      // The auth user keeps the account id. Role and center sit in app metadata, which only this runtime can set.
      const created = await db.auth.admin.createUser({
        id: account.id,
        email: internalEmail(account.id),
        password: account.one_time_password,
        email_confirm: true,
        app_metadata: { role: account.role, center_id: account.center_id },
      } as Parameters<typeof db.auth.admin.createUser>[0]);
      if (created.error) throw new Error('auth user creation failed');

      const records = await db.rpc('admin_create_account_records', {
        p_account_id: account.id,
        p_center_id: account.center_id,
        p_role: account.role,
        p_full_name: account.full_name,
        p_username: account.username,
        p_phone: account.phone,
        p_created_by: account.created_by,
        p_cohort_id: account.cohort_id,
      });
      if (records.error) {
        await db.auth.admin.deleteUser(account.id); // no half-made account
        const text = `${records.error.message} ${records.error.details ?? ''}`;
        if (records.error.code === '23505' && text.includes('accounts_username_key')) throw new DuplicateAccountError('username');
        if (records.error.code === '23505' && text.includes('accounts_phone_key')) throw new DuplicateAccountError('phone');
        throw new Error(`account records failed: ${records.error.code ?? 'unknown'}`);
      }
    },
  }),
);
