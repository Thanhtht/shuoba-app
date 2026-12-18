-- BR-02, BR-02a, AD-22, E01-REQ-24: account rules in the database, and admin_create_account_records().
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

select plan(10);

select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username) values
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Dup', 'Lan.Nguyen')$$, '23514', null,
  'BR-02a: an upper-case username is refused');

insert into auth.users (id, email) values ('a3000000-0000-0000-0000-000000000001', 'x@login.shuoba.invalid'),
  ('a3000000-0000-0000-0000-000000000002', 'y@login.shuoba.invalid'), ('a3000000-0000-0000-0000-000000000003', 'z@login.shuoba.invalid');

select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username) values
  ('a3000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Bad', 'lan nguyen')$$, '23514', null,
  'BR-02a: a username with a space is refused');
select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username) values
  ('a3000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'learner', 'Dup', 'LAN.NGUYEN')$$, '23514', null,
  'BR-02: case variant is refused by the format check');
select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username) values
  ('a3000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'learner', 'Dup', 'lan.nguyen')$$, '23505', null,
  'AD-22: a username is unique across centers');
select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username, phone) values
  ('a3000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'learner', 'Dup', 'someone', '+84912345678')$$, '23505', null,
  'AD-22: a phone number is unique across centers');
select throws_ok($$update public.accounts set username = 'other.name' where username = 'lan.nguyen'$$, '42501', null,
  'BR-02a: even the owner role cannot change a username');

-- admin_create_account_records: learner gets an enrollment ending on the cohort end date, and an audit row.
select public.admin_create_account_records('a3000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner',
  'New Learner', 'new.learner', '+84944444444', 'a1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001');
select is((select access_end_date from public.enrollments where account_id = 'a3000000-0000-0000-0000-000000000002'),
  (select end_date from public.cohorts where id = 'd1000000-0000-0000-0000-000000000001'),
  'E01-REQ-24: the enrollment ends on the cohort end date');
select is((select must_set_password from public.accounts where id = 'a3000000-0000-0000-0000-000000000002'), true, 'BR-04: a new account must set a password');
select is((select details::text from public.audit_log where target_account_id = 'a3000000-0000-0000-0000-000000000002' and action = 'account_created'),
  '{"role": "learner"}', 'AD-23: the audit row holds ids and role only');
select throws_ok($$select public.admin_create_account_records('a3000000-0000-0000-0000-000000000003', 'bbbbbbbb-0000-0000-0000-00000000000b', 'learner',
  'X', 'x.y.z', null, 'b1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001')$$, 'P0002', null,
  'AD-17: a cohort of another center is refused');

select * from finish();
rollback;
