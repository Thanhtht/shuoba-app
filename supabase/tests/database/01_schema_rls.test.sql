-- AD-2, BR-05, BR-13, AD-23: every table has row-level security and a policy, no password is readable,
-- nobody can delete, the audit log is insert-only.
begin;
select plan(12);

select ok(
  (select count(*) = 0 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  'AD-2: every public table has row-level security on');

select ok(
  (select count(*) = 0 from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r'
     and not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)),
  'AD-2: every public table has at least one policy');

select ok(
  (select count(*) = 0 from information_schema.columns
   where table_schema = 'public' and table_name = 'accounts'
     and column_name ~* '(^|_)(password|passwd|hash|secret|token)(_|$)'
     and column_name <> 'must_set_password'),
  'BR-05: accounts has no password or hash column');

select ok(
  (select count(*) = 0 from information_schema.columns
   where table_schema = 'public' and column_name ~* '(encrypted_password|password_hash|one_time_password)'),
  'BR-05: no table in public stores a password or hash');

select ok(not has_table_privilege('authenticated', 'auth.users', 'select'), 'BR-05: authenticated cannot read auth.users');
select ok(not has_table_privilege('anon', 'auth.users', 'select'), 'BR-05: anon cannot read auth.users');
select ok(not has_table_privilege('anon', 'public.accounts', 'select'), 'anon cannot read accounts');

select ok(
  (select count(*) = 0 from information_schema.role_table_grants
   where table_schema = 'public' and grantee in ('anon', 'authenticated') and privilege_type in ('DELETE', 'TRUNCATE')),
  'BR-13: no app role can delete or truncate');

select ok(
  (select count(*) = 0 from pg_policies
   where schemaname = 'public' and tablename = 'audit_log' and cmd in ('UPDATE', 'DELETE', 'ALL', 'INSERT')),
  'AD-23: audit_log has only select policies');

select ok(
  (select count(*) = 0 from information_schema.role_table_grants
   where table_schema = 'public' and table_name = 'audit_log' and grantee in ('anon', 'authenticated')
     and privilege_type <> 'SELECT'),
  'AD-23: app roles can only read audit_log');

select ok(not has_column_privilege('authenticated', 'public.accounts', 'role', 'update'), 'AD-19: apps cannot update role');
select ok(not has_column_privilege('authenticated', 'public.accounts', 'username', 'update'), 'BR-02a: apps cannot update username');

select * from finish();
rollback;
