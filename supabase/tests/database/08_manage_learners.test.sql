-- Story 1.4: audit triggers, enroll_learner, set_account_status, reset/anonymize helpers, access end date, no delete.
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

select plan(17);

-- Lan (a2…01) is in K1. Co Ha (admin of A) manages her.
select pg_temp.act_as('a1000000-0000-0000-0000-000000000001', '5a100000-0000-0000-0000-000000000001', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a');

-- E01-REQ-27: enroll an existing learner in another Lớp; access ends on that Lớp's end date.
select lives_ok($$select public.enroll_learner('a2000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000002')$$,
  'E01-REQ-27: a teacher adds Lan to K2');
select is((select access_end_date from public.enrollments where account_id = 'a2000000-0000-0000-0000-000000000001'
           and cohort_id = 'd1000000-0000-0000-0000-000000000002'), current_date + 90, 'E01-REQ-27: access ends on the Lớp end date');
select throws_ok($$select public.enroll_learner('a2000000-0000-0000-0000-000000000001', 'db000000-0000-0000-0000-000000000001')$$,
  'P0002', 'NOT_FOUND', 'AD-17: another center''s Lớp looks missing');

-- E01-REQ-30, 31: change the end date, remove an enrollment.
update public.enrollments set access_end_date = current_date + 120 where id = 'e1000000-0000-0000-0000-000000000001';
update public.enrollments set status = 'removed'
  where account_id = 'a2000000-0000-0000-0000-000000000001' and cohort_id = 'd1000000-0000-0000-0000-000000000002';
update public.accounts set device_limit = 2 where id = 'a2000000-0000-0000-0000-000000000001';

-- E01-REQ-37: each change leaves an audit row naming the teacher, with no personal data in details.
select is((select count(*)::int from public.audit_log where actor_id = 'a1000000-0000-0000-0000-000000000001'
           and action in ('enrollment_added', 'access_end_date_changed', 'enrollment_removed', 'device_limit_changed')), 4,
  'E01-REQ-37: add, new date, removal and device limit are logged by the teacher');
select is((select details from public.audit_log where action = 'device_limit_changed'), '{"from": 1, "to": 2}'::jsonb,
  'AD-23: details hold numbers only');

-- E01-REQ-34, 45: lock ends sessions; E01-REQ-46: a refused request says ACCOUNT_LOCKED.
select lives_ok($$select public.set_account_status('a2000000-0000-0000-0000-000000000001', 'locked')$$, 'E01-REQ-34: a teacher locks Lan');
reset role;
select is((select count(*)::int from auth.sessions where user_id = 'a2000000-0000-0000-0000-000000000001'), 0, 'E01-REQ-45: the lock ended her sessions');
select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok($$select * from public.get_my_courses()$$, '28000', 'ACCOUNT_LOCKED', 'E01-REQ-46: a locked learner is told so');
reset role;
select pg_temp.act_as('a2000000-0000-0000-0000-000000000002', '5a200000-0000-0000-0000-000000000099', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok($$select * from public.get_my_courses()$$, '28000', 'SESSION_ENDED', 'E01-REQ-11: an ended session of an active account stays SESSION_ENDED');
reset role;

-- A teacher cannot target an admin or themselves (AD-19).
select pg_temp.act_as('a1000000-0000-0000-0000-000000000001', '5a100000-0000-0000-0000-000000000001', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a');
select throws_ok($$select public.set_account_status('a1000000-0000-0000-0000-000000000001', 'locked')$$, '42501', 'FORBIDDEN', 'a teacher cannot lock themselves');
select lives_ok($$select public.set_account_status('a2000000-0000-0000-0000-000000000001', 'active')$$, 'unlock works');

-- BR-13: nothing can be deleted.
select throws_ok($$delete from public.cohorts where id = 'd1000000-0000-0000-0000-000000000001'$$, '42501', null, 'BR-13: no delete on cohorts');
select throws_ok($$delete from public.enrollments where id = 'e1000000-0000-0000-0000-000000000001'$$, '42501', null, 'BR-13: no delete on enrollments');
select throws_ok($$delete from public.audit_log$$, '42501', null, 'AD-23: no delete on the audit log');

-- Hiding a Lớp is logged.
update public.cohorts set status = 'hidden' where id = 'd1000000-0000-0000-0000-000000000002';
select is((select count(*)::int from public.audit_log where action = 'cohort_hidden'), 1, 'E01-REQ-34: hiding a Lớp is logged');
reset role;

-- E01-REQ-32, 40: three resets in a month count three learners; the monthly query works.
select public.reset_password_records('a2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001');
select public.reset_password_records('a2000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001');
select public.reset_password_records('a2000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001');
select is((select count(distinct target_account_id)::int from public.audit_log
           where action = 'password_reset' and date_trunc('month', created_at) = date_trunc('month', now())), 2,
  'E01-REQ-40: the monthly query counts learners reset (Lan twice counts once)');

-- E01-REQ-35: anonymize erases personal data and keeps the enrollment.
select public.anonymize_account_records('a2000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001');
select ok((select full_name = 'Học viên đã xoá' and phone is null and status = 'anonymized' and username::text like 'deleted-%'
           from public.accounts where id = 'a2000000-0000-0000-0000-000000000002'), 'E01-REQ-35: name, phone and login are erased');
select * from finish();
rollback;
