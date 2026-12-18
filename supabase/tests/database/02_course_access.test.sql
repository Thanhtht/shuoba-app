-- BR-06, INV-4, AD-5, AD-6: course access follows active enrollments, the Vietnam-time end date and a live session.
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

select plan(15);

-- Lan (K1 learner) sees only her course.
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.courses), 1, 'BR-06: Lan sees exactly one course');
select is((select name from public.courses), 'Tieng Trung 1', 'BR-06: it is her own course');
select is((select count(*)::int from public.courses where id = 'c1000000-0000-0000-0000-000000000002'), 0,
  'BR-06: another Lop course returns no rows');
select is((select count(*)::int from public.courses where id = 'cb000000-0000-0000-0000-000000000001'), 0,
  'AD-17: a course of center B returns no rows');
select is(public.can_access_course('c1000000-0000-0000-0000-000000000001'), true, 'can_access_course true for her course');
select is(public.can_access_course('c1000000-0000-0000-0000-000000000002'), false, 'can_access_course false for another course');
select is((select count(*)::int from public.get_my_courses()), 1, 'E01-REQ-13: get_my_courses returns one row');
select is((select course_name || '/' || cohort_name from public.get_my_courses()), 'Tieng Trung 1/Lop K1',
  'E01-REQ-13: course and Lop names come back');
select is((select count(*)::int from public.accounts), 1, 'a learner reads only her own account row');
reset role;

-- Minh has no enrollment (E01-REQ-14).
select pg_temp.act_as('a2000000-0000-0000-0000-000000000002', '5a200000-0000-0000-0000-000000000002', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.courses), 0, 'E01-REQ-14: no enrollment sees no courses');
select is((select count(*)::int from public.get_my_courses()), 0, 'E01-REQ-14: get_my_courses is empty');
reset role;

-- Expired enrollment (INV-4): end date yesterday in Vietnam time.
update public.enrollments set access_end_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1;
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.courses), 0, 'INV-4: an expired enrollment shows no course');
select is((select is_expired from public.get_my_courses()), true, 'E01-REQ-15: expired row is flagged');
reset role;

-- Ends at the end of the access end date: today in Vietnam time still works.
update public.enrollments set access_end_date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is(public.can_access_course('c1000000-0000-0000-0000-000000000001'), true, 'INV-4: the end date itself still has access');
reset role;

-- Removed enrollment, then an ended session.
update public.enrollments set access_end_date = current_date + 30, status = 'removed';
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.courses), 0, 'BR-06: a removed enrollment shows no course');
reset role;

select * from finish();
rollback;
