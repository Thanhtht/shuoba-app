-- Story 1.5: a super_admin locks, unlocks and resets admin (teacher) accounts; a teacher cannot (E01-REQ-36, E01-REQ-44).
begin;
insert into public.centers (id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Center A');

insert into auth.users (id, email) values
  ('a0000000-0000-0000-0000-000000000001', 'owner@login.shuoba.invalid'),
  ('a1000000-0000-0000-0000-000000000001', 'ha@login.shuoba.invalid'),
  ('a1000000-0000-0000-0000-000000000002', 'mai@login.shuoba.invalid');

insert into public.accounts (id, center_id, role, full_name, username, phone, must_set_password) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'super_admin', 'Owner', 'owner', null, false),
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Ha', 'co.ha', null, false),
  ('a1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Mai', 'co.mai', null, false);

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('5a000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', now(), now()),
  ('5a100000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', now(), now()),
  ('5a100000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', now(), now());

create or replace function pg_temp.act_as(p_user uuid, p_session uuid, p_role text, p_center uuid) returns void
language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'session_id', p_session,
    'app_metadata', json_build_object('role', p_role, 'center_id', p_center))::text, true);
  set local role authenticated;
end $f$;
grant execute on function pg_temp.act_as(uuid, uuid, text, uuid) to public;

select plan(9);

-- A teacher (Co Ha) cannot see other admin accounts, lock a colleague or reset one.
select pg_temp.act_as('a1000000-0000-0000-0000-000000000001', '5a100000-0000-0000-0000-000000000001', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.accounts where role in ('admin', 'super_admin') and id <> auth.uid()), 0,
  'E01-REQ-36: a teacher cannot list admin accounts');
select throws_ok($$select public.set_account_status('a1000000-0000-0000-0000-000000000002', 'locked')$$, '42501', 'FORBIDDEN',
  'E01-REQ-36: a teacher cannot lock another admin');
reset role;

-- The super_admin sees both teachers and locks Co Ha.
select pg_temp.act_as('a0000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000001', 'super_admin', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.accounts where role = 'admin'), 2, 'E01-REQ-36: the super_admin lists the teachers');
select lives_ok($$select public.set_account_status('a1000000-0000-0000-0000-000000000001', 'locked')$$, 'E01-REQ-36: the super_admin locks a teacher');
reset role;

select is((select count(*)::int from auth.sessions where user_id = 'a1000000-0000-0000-0000-000000000001'), 0,
  'E01-REQ-36: locking ends the teacher''s sessions');
select is((select status::text from public.accounts where id = 'a1000000-0000-0000-0000-000000000001'), 'locked', 'the teacher is locked');
select is((select actor_id::text from public.audit_log where action = 'account_locked'
           and target_account_id = 'a1000000-0000-0000-0000-000000000001'), 'a0000000-0000-0000-0000-000000000001',
  'E01-REQ-36: the audit row names the super_admin');

-- Unlock, then reset (E01-REQ-44): sessions end, the teacher must set a new password, the reset is logged.
select pg_temp.act_as('a0000000-0000-0000-0000-000000000001', '5a000000-0000-0000-0000-000000000001', 'super_admin', 'aaaaaaaa-0000-0000-0000-00000000000a');
select public.set_account_status('a1000000-0000-0000-0000-000000000001', 'active');
reset role;
select public.reset_password_records('a1000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001');
select ok((select must_set_password from public.accounts where id = 'a1000000-0000-0000-0000-000000000002')
          and not exists (select 1 from auth.sessions where user_id = 'a1000000-0000-0000-0000-000000000002'),
  'E01-REQ-44: a reset ends the teacher''s sessions and requires a new password');
select is((select count(*)::int from public.audit_log where action in ('account_unlocked', 'password_reset')), 2,
  'E01-REQ-36: unlock and reset are logged');

select * from finish();
rollback;
