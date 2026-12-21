-- Story 1.3: end_oldest_sessions() (E01-REQ-10), ended sessions (E01-REQ-11), 30-day learner session (E01-REQ-12),
-- change_my_phone() (E01-REQ-18, E01-REQ-19) and login_lockout_seconds() (E01-REQ-07).
begin;
-- Fixtures: two centers, admins, learners, courses, cohorts, one active enrollment.
insert into public.centers (id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Center A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Center B');

insert into auth.users (id, email) values
  ('a1000000-0000-0000-0000-000000000001', 'admin-a@login.shuoba.invalid'),
  ('b1000000-0000-0000-0000-000000000001', 'admin-b@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000001', 'lan@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000002', 'minh@login.shuoba.invalid');

insert into public.accounts (id, center_id, role, full_name, username, phone, must_set_password) values
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Ha', 'co.ha', '+84911111111', false),
  ('b1000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'admin', 'Co Bich', 'co.bich', '+84922222222', false),
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Lan', 'lan.nguyen', '+84912345678', true),
  ('a2000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Minh', 'minh.tran', '+84933333333', true);

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('5a100000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', now(), now()),
  ('5b100000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', now(), now()),
  ('5a200000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', now(), now()),
  ('5a200000-0000-0000-0000-000000000002', 'a2000000-0000-0000-0000-000000000002', now(), now());

insert into public.courses (id, center_id, name) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Tieng Trung 1'),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Tieng Trung 2'),
  ('cb000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Course of B');

insert into public.cohorts (id, center_id, course_id, name, end_date) values
  ('d1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Lop K1', current_date + 90),
  ('d1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000002', 'Lop K2', current_date + 90),
  ('db000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'cb000000-0000-0000-0000-000000000001', 'Lop B1', current_date + 90);

insert into public.enrollments (id, center_id, account_id, course_id, cohort_id, access_end_date) values
  ('e1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001',
   'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90);

-- Test helper: act as a signed-in account (what the API does with a valid token).
create or replace function pg_temp.act_as(p_user uuid, p_session uuid, p_role text, p_center uuid) returns void
language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'session_id', p_session,
    'app_metadata', json_build_object('role', p_role, 'center_id', p_center))::text, true);
  set local role authenticated;
end $f$;
grant execute on function pg_temp.act_as(uuid, uuid, text, uuid) to public;

select plan(18);

-- E01-REQ-10: keep only the newest session(s) of an account.
insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('5a200000-0000-0000-0000-0000000000a2', 'a2000000-0000-0000-0000-000000000001', now() + interval '1 minute', now()),
  ('5a200000-0000-0000-0000-0000000000a3', 'a2000000-0000-0000-0000-000000000001', now() + interval '2 minutes', now());
select is(public.end_oldest_sessions('a2000000-0000-0000-0000-000000000001', 1), 2, 'E01-REQ-10: two older sessions are removed');
select is((select array_agg(id::text) from auth.sessions where user_id = 'a2000000-0000-0000-0000-000000000001'),
  array['5a200000-0000-0000-0000-0000000000a3'], 'only the newest session of Lan remains');
select is((select count(*)::int from auth.sessions where user_id = 'a2000000-0000-0000-0000-000000000002'), 1, 'another account is untouched');
select is(public.end_oldest_sessions('a2000000-0000-0000-0000-000000000001', 1), 0, 'nothing more to remove');

-- E01-REQ-11: the removed session reads nothing and is refused with SESSION_ENDED.
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.accounts), 0, 'E01-REQ-11: an ended session reads no account row');
select throws_ok('select * from public.get_my_account()', '28000', 'SESSION_ENDED', 'get_my_account refuses an ended session');
select throws_ok($$select public.change_my_phone('+84999999999')$$, '28000', 'SESSION_ENDED', 'change_my_phone refuses an ended session');
reset role;

-- E01-REQ-12: a learner session that is 30 days old is still active.
update auth.sessions set created_at = now() - interval '30 days', updated_at = now() - interval '30 days'
  where id = '5a200000-0000-0000-0000-0000000000a3';
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-0000000000a3', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is(public.is_session_active(), true, 'E01-REQ-12: a 30-day-old learner session is active');
select is((select username from public.get_my_account()), 'lan.nguyen', 'get_my_account returns the own username');

-- E01-REQ-18, E01-REQ-19: change the phone number.
select throws_ok($$select public.change_my_phone('0912')$$, '22023', 'PHONE_INVALID', 'a bad number is refused');
select throws_ok($$select public.change_my_phone('+84933333333')$$, '23505', 'PHONE_TAKEN', 'E01-REQ-19: a number of another account is refused');
select lives_ok($$select public.change_my_phone('+886912345678')$$, 'E01-REQ-18: a new unused number is accepted');
select is((select phone from public.get_my_account()), '+886912345678', 'the new number is shown');
reset role;
select is((select count(*)::int from public.accounts where phone = '+84912345678'), 0, 'E01-REQ-18: the old number finds no account');

-- E01-REQ-07: lockout. 10 failures within 15 minutes pause the identifier until 15 minutes after the newest.
select is(public.login_lockout_seconds('lan.nguyen'), 0, 'no failures: not locked');
insert into public.login_attempts (identifier, succeeded, created_at)
  select 'lan.nguyen', false, now() - (g || ' minutes')::interval from generate_series(1, 9) g;
select is(public.login_lockout_seconds('lan.nguyen'), 0, 'E01-REQ-07: 9 failures do not lock');
insert into public.login_attempts (identifier, succeeded, created_at) values ('lan.nguyen', false, now() - interval '10 seconds');
select ok(public.login_lockout_seconds('lan.nguyen') between 880 and 890, 'E01-REQ-07: 10 failures lock for about 15 minutes');
insert into public.login_attempts (identifier, succeeded) values ('lan.nguyen', true);
select is(public.login_lockout_seconds('lan.nguyen'), 0, 'a success starts the count again');

select * from finish();
rollback;
