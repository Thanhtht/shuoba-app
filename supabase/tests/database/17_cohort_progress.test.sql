-- E04 story 2: Lớp overview, learner progress, name-change log (E04-REQ-35..64). Days are Vietnam calendar days.
begin;
select plan(63);

insert into public.centers (id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Center A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Center B');

insert into auth.users (id, email) values
  ('a1000000-0000-0000-0000-000000000001', 'admin-a@login.shuoba.invalid'),
  ('b1000000-0000-0000-0000-000000000001', 'admin-b@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000001', 'idle.12@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000002', 'idle.9@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000003', 'failed.today@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000004', 'finished@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000005', 'expired@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000006', 'locked@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000007', 'new.3@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000008', 'new.8@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000009', 'no.password@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000010', 'idle.6@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000011', 'idle.7@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000012', 'anon@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000013', 'removed@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000014', 'video.only@login.shuoba.invalid');
insert into public.accounts (id, center_id, role, full_name, username, phone, must_set_password) values
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Ha', 'co.ha', '+84911111111', false),
  ('b1000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'admin', 'Co Bich', 'co.bich', '+84922222222', false),
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Idle12', 'idle.12', '+84900000101', false),
  ('a2000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Idle9', 'idle.9', '+84900000202', false),
  ('a2000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'FailedToday', 'failed.today', '+84900000303', false),
  ('a2000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Finished', 'finished', '+84900000404', false),
  ('a2000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Expired', 'expired', '+84900000505', false),
  ('a2000000-0000-0000-0000-000000000006', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Locked', 'locked', '+84900000606', false),
  ('a2000000-0000-0000-0000-000000000007', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'New3', 'new.3', '+84900000707', false),
  ('a2000000-0000-0000-0000-000000000008', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'New8', 'new.8', '+84900000808', false),
  ('a2000000-0000-0000-0000-000000000009', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'NoPassword', 'no.password', '+84900000909', true),
  ('a2000000-0000-0000-0000-000000000010', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Idle6', 'idle.6', '+84900001010', false),
  ('a2000000-0000-0000-0000-000000000011', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Idle7', 'idle.7', '+84900001111', false),
  ('a2000000-0000-0000-0000-000000000012', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Anon', 'anon', '+84900001212', false),
  ('a2000000-0000-0000-0000-000000000013', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Removed', 'removed', '+84900001313', false),
  ('a2000000-0000-0000-0000-000000000014', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'VideoOnly', 'video.only', '+84900001414', false);
update public.accounts set status = 'locked' where id = 'a2000000-0000-0000-0000-000000000006';
update public.accounts set status = 'anonymized' where id = 'a2000000-0000-0000-0000-000000000012';

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('5a100000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', now(), now()),
  ('5b100000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', now(), now()),
  ('5a200000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', now(), now());

insert into public.courses (id, center_id, name) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Course 1'),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Course 2');
insert into public.cohorts (id, center_id, course_id, name, end_date) values
  ('d1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'K1', current_date + 90),
  ('d1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Empty', current_date + 90);
-- Three published lessons and one hidden lesson (hidden work still counts as study).
insert into public.lessons (id, center_id, course_id, name, position, status, first_published_at) values
  ('e0000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Bai 1', 10, 'published', now()),
  ('e0000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Bai 2', 20, 'published', now()),
  ('e0000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Bai 3', 30, 'published', now()),
  ('e0000000-0000-0000-0000-000000000004', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Hidden', 40, 'hidden', now());

insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date, status, created_at) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000002', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000004', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000005', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date - 1, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000006', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000007', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '3 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000008', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '8 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000009', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000010', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000011', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000012', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000013', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'removed', now() - interval '40 days'),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000014', 'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90, 'active', now() - interval '40 days');

-- Study history. comp(account, lesson number, days ago); att(account, lesson number, days ago, percent).
create function pg_temp.comp(a uuid, n int, d numeric) returns void language sql as $f$
  insert into public.lesson_completions (center_id, account_id, lesson_id, completed_at)
  values ('aaaaaaaa-0000-0000-0000-00000000000a', a, ('e0000000-0000-0000-0000-00000000000' || n)::uuid, now() - make_interval(secs => d * 86400)) $f$;
create function pg_temp.att(a uuid, n int, d numeric, pct int) returns void language sql as $f$
  insert into public.quiz_attempts (center_id, account_id, lesson_id, submission_id, submitted_at, correct_count, total_count, score_percent, passed, completed_lesson, completed_course, items)
  values ('aaaaaaaa-0000-0000-0000-00000000000a', a, ('e0000000-0000-0000-0000-00000000000' || n)::uuid, gen_random_uuid(),
          now() - make_interval(secs => d * 86400), pct / 10, 10, pct, pct >= 80, false, false, '[]'::jsonb) $f$;

select pg_temp.comp('a2000000-0000-0000-0000-000000000001', 1, 12);
select pg_temp.comp('a2000000-0000-0000-0000-000000000002', 1, 20); select pg_temp.att('a2000000-0000-0000-0000-000000000002', 2, 9, 60);
select pg_temp.comp('a2000000-0000-0000-0000-000000000003', 1, 10); select pg_temp.att('a2000000-0000-0000-0000-000000000003', 2, 0.01, 50); select pg_temp.att('a2000000-0000-0000-0000-000000000003', 2, 0.02, 90);
select pg_temp.comp('a2000000-0000-0000-0000-000000000004', 1, 30); select pg_temp.comp('a2000000-0000-0000-0000-000000000004', 2, 30); select pg_temp.comp('a2000000-0000-0000-0000-000000000004', 3, 30); select pg_temp.att('a2000000-0000-0000-0000-000000000004', 2, 31, 100);
select pg_temp.comp('a2000000-0000-0000-0000-000000000005', 1, 15);
select pg_temp.comp('a2000000-0000-0000-0000-000000000006', 1, 12);
select pg_temp.comp('a2000000-0000-0000-0000-000000000010', 1, 6);
select pg_temp.comp('a2000000-0000-0000-0000-000000000011', 1, 7);
select pg_temp.comp('a2000000-0000-0000-0000-000000000013', 1, 1);
select pg_temp.comp('a2000000-0000-0000-0000-000000000014', 4, 0.01);


create temp table res (k text primary key, r jsonb);
grant all on res to public;
create temp table ids (k text primary key, v uuid);
grant all on ids to public;

create or replace function pg_temp.act_as(p_user uuid, p_session uuid, p_role text, p_center uuid) returns void
language plpgsql as $f$
begin
  perform set_config('request.jwt.claims', json_build_object(
    'sub', p_user, 'role', 'authenticated', 'session_id', p_session,
    'app_metadata', json_build_object('role', p_role, 'center_id', p_center))::text, true);
  set local role authenticated;
end $f$;
grant execute on function pg_temp.act_as(uuid, uuid, text, uuid) to public;
create or replace function pg_temp.as_ha() returns void language sql as $$
  select pg_temp.act_as('a1000000-0000-0000-0000-000000000001', '5a100000-0000-0000-0000-000000000001', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a') $$;
create or replace function pg_temp.as_bich() returns void language sql as $$
  select pg_temp.act_as('b1000000-0000-0000-0000-000000000001', '5b100000-0000-0000-0000-000000000001', 'admin', 'bbbbbbbb-0000-0000-0000-00000000000b') $$;
create or replace function pg_temp.as_idle12() returns void language sql as $$
  select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a') $$;
grant execute on function pg_temp.as_ha(), pg_temp.as_bich(), pg_temp.as_idle12() to public;

-- Reads one learner's field from the stored overview.
create or replace function pg_temp.f(p_user text, p_field text) returns text language sql as $$
  select l ->> p_field from res, jsonb_array_elements(res.r -> 'learners') l where res.k = 'k1' and l ->> 'username' = p_user $$;
grant execute on function pg_temp.f(text, text) to public;

-- Access ending soon: +7 days is marked, +8 is not (E04-REQ-47). A second course for failed.today and a third attempt.
update public.enrollments set access_end_date = current_date + 7 where account_id = 'a2000000-0000-0000-0000-000000000010';
update public.enrollments set access_end_date = current_date + 8 where account_id = 'a2000000-0000-0000-0000-000000000011';
select pg_temp.att('a2000000-0000-0000-0000-000000000003', 2, 5, 70);
insert into public.cohorts (id, center_id, course_id, name, end_date) values
  ('d1000000-0000-0000-0000-000000000003', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000002', 'K2', current_date + 90);
insert into public.lessons (id, center_id, course_id, name, position, status, first_published_at) values
  ('e0000000-0000-0000-0000-000000000005', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000002', 'Other bai 1', 10, 'published', now());
insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000003', 'c1000000-0000-0000-0000-000000000002', 'd1000000-0000-0000-0000-000000000003', current_date + 90);

select pg_temp.as_ha();
insert into res select 'k1', public.get_cohort_progress('d1000000-0000-0000-0000-000000000001');

select is(((select r from res where k = 'k1') -> 'cohort' ->> 'name'), 'K1', 'E04-REQ-35: the overview names the Lớp');
select is(jsonb_array_length((select r from res where k = 'k1') -> 'lessons'), 3, 'E04-REQ-56: the overview lists the three published lessons only');
select is(jsonb_array_length((select r from res where k = 'k1') -> 'learners'), 12, 'E04-REQ-58: every enrolled learner, with removed and anonymized left out');
select is((select count(*)::int from res, jsonb_array_elements(res.r -> 'learners') l where res.k = 'k1' and l ->> 'username' in ('removed', 'anon')), 0, 'removed enrollments and anonymized accounts are not listed');
select is(pg_temp.f('idle.12', 'status'), 'behind', 'E04-REQ-42: 12 days without study is Chậm tiến độ');
select is(pg_temp.f('idle.12', 'idle_days'), '12', 'E04-REQ-40: 12 idle days');
select is(pg_temp.f('idle.9', 'status'), 'behind', 'E04-REQ-39: a failed quiz counts as study (9 days ago)');
select is(pg_temp.f('idle.9', 'idle_days'), '9', 'E04-REQ-39: idle days follow the failed quiz, not the older completion');
select is(pg_temp.f('failed.today', 'idle_days'), '0', 'E04-REQ-39: a failed quiz today is study today, not the completion 10 days ago');
select is(pg_temp.f('failed.today', 'status'), 'studying', 'E04-REQ-41: studied today is Đang học');
select is(pg_temp.f('failed.today', 'latest_score_percent'), '50', 'E04-REQ-37: latest score is the latest attempt, not the best one earlier');
select is(pg_temp.f('failed.today', 'latest_passed'), 'false', 'E04-REQ-38: the latest attempt failed, so it is marked');
select is(pg_temp.f('idle.9', 'latest_passed'), 'false', 'E04-REQ-38: a failed latest score is marked');
select is(pg_temp.f('finished', 'status'), 'finished', 'E04-REQ-45: every lesson done is Đã học xong, never slow');
select is(pg_temp.f('finished', 'lessons_done'), '3', 'E04-REQ-37: progress 3 of 3');
select is(pg_temp.f('finished', 'lessons_total'), '3', 'E04-REQ-37: progress total counts published lessons');
select is(pg_temp.f('finished', 'current_lesson_number'), null, 'a finished learner has no current lesson');
select is(pg_temp.f('expired', 'status'), 'expired', 'E04-REQ-46: passed access end date is Hết hạn');
select is(pg_temp.f('locked', 'status'), 'locked', 'E04-REQ-64: a locked learner idle for 12 days is Đã khoá, not slow');
select is(pg_temp.f('new.3', 'status'), 'studying', 'E04-REQ-43: enrolled 3 days ago and never studied is Đang học');
select is(pg_temp.f('new.3', 'started'), 'false', 'a learner who never studied has not started');
select is(pg_temp.f('new.3', 'days_since_study'), null, 'no study date for a learner who never studied');
select is(pg_temp.f('new.8', 'status'), 'behind', 'E04-REQ-43: enrolled 8 days ago and never studied is Chậm tiến độ');
select is(pg_temp.f('no.password', 'status'), 'password_not_set', 'E04-REQ-44: Chưa đổi mật khẩu replaces a study status');
select is(pg_temp.f('idle.6', 'status'), 'studying', 'E04-REQ-42: 6 days is still Đang học');
select is(pg_temp.f('idle.7', 'status'), 'behind', 'E04-REQ-42: 7 days is Chậm tiến độ');
select is(pg_temp.f('video.only', 'status'), 'studying', 'a learner with only study on a hidden lesson is Đang học');
select is(pg_temp.f('video.only', 'idle_days'), '0', 'study on a hidden lesson of the course counts (E04-REQ-39)');
select is(pg_temp.f('idle.12', 'current_lesson_number'), '2', 'E04-REQ-37: current lesson is the next one to do');
select is(pg_temp.f('idle.12', 'lessons_done'), '1', 'E04-REQ-37: one lesson done');
select is(pg_temp.f('idle.12', 'ends_soon'), 'false', 'E04-REQ-47: access far away is not marked');
select is((select array_agg(l ->> 'username' order by o) from res, jsonb_array_elements(res.r -> 'learners') with ordinality as e(l, o) where res.k = 'k1' and o <= 4),
  array['no.password', 'idle.12', 'idle.9', 'new.8'], 'E04-REQ-40: slowest first (40, 12, 9, 8 days)');
select is((select array_agg(l ->> 'status' order by o) from res, jsonb_array_elements(res.r -> 'learners') with ordinality as e(l, o) where res.k = 'k1' and o > 9),
  array['finished', 'expired', 'locked']::text[], 'E04-REQ-40: finished, expired and locked learners are last');

select is(pg_temp.f('idle.6', 'ends_soon'), 'true', 'E04-REQ-47: access ending within 7 days is marked');
select is(pg_temp.f('idle.7', 'ends_soon'), 'false', 'E04-REQ-47: access ending in 8 days is not marked');
select is(pg_temp.f('expired', 'ends_soon'), 'false', 'an expired learner is not "ending soon"');

-- Cells of the score sheet (E04-REQ-56, E04-REQ-57).
create function pg_temp.cell(p_user text, p_n int, p_field text) returns text language sql as $f$
  select c ->> p_field from res, jsonb_array_elements(res.r -> 'learners') l, jsonb_array_elements(l -> 'cells') with ordinality as e(c, o)
  where res.k = 'k1' and l ->> 'username' = p_user and o = p_n $f$;
grant execute on function pg_temp.cell(text, int, text) to public;
select is(pg_temp.cell('finished', 1, 'completed'), 'true', 'E04-REQ-57: completed without an attempt - completed');
select is(pg_temp.cell('finished', 1, 'best_score_percent'), null, 'E04-REQ-57: completed without an attempt - no score');
select is(pg_temp.cell('finished', 2, 'best_score_percent'), '100', 'E04-REQ-56: best score of a completed lesson');
select is(pg_temp.cell('idle.12', 3, 'completed'), 'false', 'E04-REQ-57: neither completed nor attempted - not completed');
select is(pg_temp.cell('idle.12', 3, 'best_score_percent'), null, 'E04-REQ-57: neither completed nor attempted - no score');
select is(pg_temp.cell('failed.today', 2, 'best_score_percent'), '90', 'E04-REQ-56: best score is the highest of three attempts');

-- Empty Lớp (E04-REQ-49) and unknown Lớp.
insert into res select 'k2', public.get_cohort_progress('d1000000-0000-0000-0000-000000000002');
select is(jsonb_array_length((select r from res where k = 'k2') -> 'learners'), 0, 'E04-REQ-49: an empty Lớp has no rows');
select throws_ok($$select public.get_cohort_progress('d1000000-0000-0000-0000-0000000000ff')$$, 'P0002', 'NOT_FOUND', 'an unknown Lớp is NOT_FOUND');

-- Learner detail (E04-REQ-50, E04-REQ-51, E04-REQ-59).
insert into res select 'p3', public.get_learner_progress('a2000000-0000-0000-0000-000000000003');
select is(jsonb_array_length((select r from res where k = 'p3')), 2, 'E04-REQ-50: both courses are listed');
select is((select r from res where k = 'p3') -> 0 -> 'lessons' -> 1 ->> 'attempt_count', '3', 'E04-REQ-50: lesson 2 shows 3 attempts');
select is((select r from res where k = 'p3') -> 0 -> 'lessons' -> 1 ->> 'best_score_percent', '90', 'E04-REQ-50, E04-REQ-59: lesson 2 shows the same best score as the overview');
select is((select r from res where k = 'p3') -> 0 -> 'lessons' -> 0 ->> 'best_score_percent', null, 'E04-REQ-51: a lesson without an attempt has no score');
select is((select r from res where k = 'p3') -> 0 -> 'lessons' -> 2 ->> 'completed_at', null, 'a lesson not completed has no date');
select is((select r from res where k = 'p3') -> 1 ->> 'course_name', 'Course 2', 'the second course follows the first');
insert into res select 'p4', public.get_learner_progress('a2000000-0000-0000-0000-000000000004');
select isnt((select r from res where k = 'p4') -> 0 -> 'lessons' -> 0 ->> 'completed_at', null, 'a completed lesson shows its date');
select is(public.get_learner_progress('a2000000-0000-0000-0000-000000000013'), '[]'::jsonb, 'a removed enrollment is not listed');
select is(public.get_learner_progress('a2000000-0000-0000-0000-000000000012'), '[]'::jsonb, 'an anonymized learner has no progress listed');
select throws_ok($$select public.get_learner_progress('a1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'an admin account is not a learner');

-- Name change: logged with ids only (E04-REQ-52).
update public.accounts set full_name = 'Idle Twelve' where id = 'a2000000-0000-0000-0000-000000000001';
update public.accounts set full_name = 'Idle Twelve' where id = 'a2000000-0000-0000-0000-000000000001';
reset role;
select is((select count(*)::int from public.audit_log where action = 'full_name_changed'), 1, 'E04-REQ-52: a changed name leaves one audit row, an unchanged one none');
select is((select details from public.audit_log where action = 'full_name_changed'), '{}'::jsonb, 'E04-REQ-52: the log holds no name (AD-23)');
select is((select target_account_id from public.audit_log where action = 'full_name_changed'), 'a2000000-0000-0000-0000-000000000001'::uuid, 'E04-REQ-52: the log names the learner by id');
select is((select actor_id from public.audit_log where action = 'full_name_changed'), 'a1000000-0000-0000-0000-000000000001'::uuid, 'E04-REQ-52: the log names the teacher by id');

-- Access (E04-REQ-61).
select pg_temp.as_idle12();
select throws_ok($$select public.get_cohort_progress('d1000000-0000-0000-0000-000000000001')$$, '42501', 'FORBIDDEN', 'E04-REQ-61: a learner cannot read the overview');
select throws_ok($$select public.get_learner_progress('a2000000-0000-0000-0000-000000000001')$$, '42501', 'FORBIDDEN', 'E04-REQ-61: a learner cannot read learner progress');
select pg_temp.as_bich();
select throws_ok($$select public.get_cohort_progress('d1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'E04-REQ-61: an admin of another center cannot read the overview');
select throws_ok($$select public.get_learner_progress('a2000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'E04-REQ-61: an admin of another center cannot read learner progress');
reset role;

-- E04-REQ-62 (OKR-4): learners with at least 3 completions in their first month after enrollment.
select is((select count(*)::int from (
  select c.account_id from public.lesson_completions c join public.enrollments e on e.account_id = c.account_id
  where c.completed_at < e.created_at + interval '1 month' group by c.account_id having count(distinct c.lesson_id) >= 3) x),
  1, 'E04-REQ-62: one learner completed 3 lessons in the first month');

select * from finish();
rollback;
