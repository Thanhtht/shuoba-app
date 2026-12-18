-- E01-REQ-38, AD-17, BR-05, BR-01: center separation and admin write limits.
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

select pg_temp.act_as('b1000000-0000-0000-0000-000000000001', '5b100000-0000-0000-0000-000000000001', 'admin', 'bbbbbbbb-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.accounts where center_id = 'aaaaaaaa-0000-0000-0000-00000000000a'), 0, 'E01-REQ-38: admin of B sees no accounts of A');
select is((select count(*)::int from public.courses where center_id = 'aaaaaaaa-0000-0000-0000-00000000000a'), 0, 'E01-REQ-38: no courses of A');
select is((select count(*)::int from public.cohorts where center_id = 'aaaaaaaa-0000-0000-0000-00000000000a'), 0, 'E01-REQ-38: no cohorts of A');
select is((select count(*)::int from public.enrollments where center_id = 'aaaaaaaa-0000-0000-0000-00000000000a'), 0, 'E01-REQ-38: no enrollments of A');
select is((select count(*)::int from public.centers), 1, 'E01-REQ-38: only own center is visible');
select is((select count(*)::int from public.courses), 1, 'admin of B sees the one course of B');
select throws_ok($$insert into public.courses (center_id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Sneaky')$$, '42501', null,
  'E01-REQ-38: admin of B cannot create a course in A');
select throws_ok($$insert into public.cohorts (center_id, course_id, name, end_date) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Sneaky', current_date)$$, '42501', null,
  'E01-REQ-38: admin of B cannot create a cohort in A');
update public.accounts set full_name = 'Hacked' where center_id = 'aaaaaaaa-0000-0000-0000-00000000000a';
reset role;
select is((select count(*)::int from public.accounts where full_name = 'Hacked'), 0, 'E01-REQ-38: admin of B changed no account of A');

select pg_temp.act_as('a1000000-0000-0000-0000-000000000001', '5a100000-0000-0000-0000-000000000001', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.accounts), 3, 'admin of A sees the learners and self, not B');
select is((select count(*)::int from public.accounts where center_id = 'bbbbbbbb-0000-0000-0000-00000000000b'), 0, 'admin of A sees nothing of B');
select throws_ok($$select password from public.accounts$$, '42703', null, 'BR-05: no password column can be read');
select throws_ok($$select id from auth.users$$, '42501', null, 'BR-05: admins cannot read auth.users');
select throws_ok($$update public.accounts set role = 'super_admin' where username = 'co.ha'$$, '42501', null, 'AD-19: an admin cannot change a role');
select throws_ok($$update public.accounts set username = 'x.y.z' where username = 'lan.nguyen'$$, '42501', null, 'BR-02a: an admin cannot change a username');
select throws_ok($$insert into public.accounts (id, center_id, role, full_name, username) values (gen_random_uuid(), 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'X', 'xxx')$$, '42501', null,
  'BR-01: an admin cannot insert accounts directly');
select throws_ok($$delete from public.courses$$, '42501', null, 'BR-13: nobody deletes courses');
select lives_ok($$insert into public.courses (center_id, name) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'Khoa moi')$$, 'E01-REQ-41: an admin creates a course in own center');
reset role;

select * from finish();
rollback;
