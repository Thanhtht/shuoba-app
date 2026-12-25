-- E03 story 1: completions, unlock order (BR-14, BR-14a), locked content refused (E03-REQ-14), progress (BR-12), permanent completion (BR-11).
begin;
insert into public.centers (id, name) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'Center A'),
  ('bbbbbbbb-0000-0000-0000-00000000000b', 'Center B');

insert into auth.users (id, email) values
  ('a1000000-0000-0000-0000-000000000001', 'admin-a@login.shuoba.invalid'),
  ('a1000000-0000-0000-0000-000000000002', 'admin-a2@login.shuoba.invalid'),
  ('b1000000-0000-0000-0000-000000000001', 'admin-b@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000001', 'lan@login.shuoba.invalid'),
  ('a2000000-0000-0000-0000-000000000002', 'minh@login.shuoba.invalid');

insert into public.accounts (id, center_id, role, full_name, username, phone, must_set_password) values
  ('a1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Ha', 'co.ha', '+84911111111', false),
  ('a1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'admin', 'Co Mai', 'co.mai', '+84911111112', false),
  ('b1000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'admin', 'Co Bich', 'co.bich', '+84922222222', false),
  ('a2000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Lan', 'lan.nguyen', '+84912345678', false),
  ('a2000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'learner', 'Minh', 'minh.tran', '+84933333333', false);

insert into auth.sessions (id, user_id, created_at, updated_at) values
  ('5a100000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', now(), now()),
  ('5a100000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', now(), now()),
  ('5b100000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', now(), now()),
  ('5a200000-0000-0000-0000-000000000001', 'a2000000-0000-0000-0000-000000000001', now(), now()),
  ('5a200000-0000-0000-0000-000000000002', 'a2000000-0000-0000-0000-000000000002', now(), now());

insert into public.courses (id, center_id, name) values
  ('c1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Course 1'),
  ('c1000000-0000-0000-0000-000000000002', 'aaaaaaaa-0000-0000-0000-00000000000a', 'Course 2'),
  ('cb000000-0000-0000-0000-000000000001', 'bbbbbbbb-0000-0000-0000-00000000000b', 'Course of B');

insert into public.cohorts (id, center_id, course_id, name, end_date) values
  ('d1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'K1', current_date + 90);

-- Lan studies Course 1. Minh has no enrollment.
insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001',
   'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90);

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
create or replace function pg_temp.as_mai() returns void language sql as $$
  select pg_temp.act_as('a1000000-0000-0000-0000-000000000002', '5a100000-0000-0000-0000-000000000002', 'admin', 'aaaaaaaa-0000-0000-0000-00000000000a') $$;
create or replace function pg_temp.as_lan() returns void language sql as $$
  select pg_temp.act_as('a2000000-0000-0000-0000-000000000001', '5a200000-0000-0000-0000-000000000001', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a') $$;
create or replace function pg_temp.as_minh() returns void language sql as $$
  select pg_temp.act_as('a2000000-0000-0000-0000-000000000002', '5a200000-0000-0000-0000-000000000002', 'learner', 'aaaaaaaa-0000-0000-0000-00000000000a') $$;
create or replace function pg_temp.as_bich() returns void language sql as $$
  select pg_temp.act_as('b1000000-0000-0000-0000-000000000001', '5b100000-0000-0000-0000-000000000001', 'admin', 'bbbbbbbb-0000-0000-0000-00000000000b') $$;
grant execute on function pg_temp.as_ha(), pg_temp.as_mai(), pg_temp.as_lan(), pg_temp.as_minh(), pg_temp.as_bich() to public;

create temp table ids (k text primary key, v uuid);
grant all on ids to public;

-- Fixtures written as the owner: lessons 1-5 published in order, one hidden and one draft lesson at the end.
insert into public.lessons (id, center_id, course_id, name, position, status, first_published_at)
select ('e0000000-0000-0000-0000-00000000000' || n)::uuid, 'aaaaaaaa-0000-0000-0000-00000000000a',
       'c1000000-0000-0000-0000-000000000001', 'Bai ' || n, n * 10,
       case when n <= 5 then 'published' when n = 6 then 'hidden' else 'draft' end::public.lesson_status,
       case when n <= 6 then now() end
from generate_series(1, 7) n;
insert into public.vocabulary_items (center_id, lesson_id, position, hanzi, pinyin, meanings)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'e0000000-0000-0000-0000-000000000002', 1, '請假', 'qingjia', '{"vi":"xin nghi"}');
-- A note image in lessons 2 and 5.
insert into storage.objects (bucket_id, name) values
  ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/e0000000-0000-0000-0000-000000000002/a.jpg'),
  ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/e0000000-0000-0000-0000-000000000005/a.jpg');

select plan(38);

-- E03-REQ-13: with no completion only the first lesson is open.
select pg_temp.as_lan();
select is((select array_agg(state order by lesson_number) from public.get_course_lessons('c1000000-0000-0000-0000-000000000001')),
          array['open', 'locked', 'locked', 'locked', 'locked'], 'E03-REQ-13: only the first lesson is open');
select is((select lesson_number from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where is_next), 1, 'the first lesson is next');
select is((select lessons_total from public.get_my_courses()), 5, 'E03-REQ-05: only published lessons count (hidden and draft left out)');
select is((select lessons_done from public.get_my_courses()), 0, 'E03-REQ-05: nothing done yet');

-- E03-REQ-14: a locked lesson gives no content and no file.
select throws_ok($$select public.get_lesson_content('e0000000-0000-0000-0000-000000000003')$$, '55000', 'LESSON_LOCKED', 'E03-REQ-14: content of a locked lesson is refused');
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 0, 'E03-REQ-14: files of locked lessons are not readable');
select throws_ok($$select public.get_lesson_content('e0000000-0000-0000-0000-000000000006')$$, 'P0002', 'NOT_FOUND', 'E03-REQ-17: a hidden lesson is not found');
select throws_ok($$select public.get_lesson_content('e0000000-0000-0000-0000-000000000007')$$, 'P0002', 'NOT_FOUND', 'E03-REQ-17: a draft lesson is not found');
select lives_ok($$select public.get_lesson_content('e0000000-0000-0000-0000-000000000001')$$, 'the first lesson opens');

-- E03-REQ-22: a locked lesson cannot be completed.
select throws_ok($$select public.mark_lesson_done('e0000000-0000-0000-0000-000000000003')$$, '55000', 'LESSON_LOCKED', 'E03-REQ-22: a locked lesson cannot be completed');
select is((select count(*)::int from public.lesson_completions), 0, 'E03-REQ-22: nothing recorded');
-- Only the database writes completions (AD-9, AD-36).
select throws_ok($$insert into public.lesson_completions (center_id, account_id, lesson_id) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003')$$,
  '42501', null, 'AD-36: a learner cannot insert a completion');
select throws_ok($$select public.record_lesson_completion('a2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000003')$$,
  '42501', null, 'AD-36: the internal function is not callable by an app role');

-- E03-REQ-19: complete lesson 1 twice: one record, the first date.
create temp table first_date (d timestamptz);
grant all on first_date to public;
insert into first_date select public.mark_lesson_done('e0000000-0000-0000-0000-000000000001');
select is(public.mark_lesson_done('e0000000-0000-0000-0000-000000000001'), (select d from first_date), 'E03-REQ-19: a second call returns the first date');
select is((select count(*)::int from public.lesson_completions), 1, 'E03-REQ-19: one completion');
select is((select array_agg(state order by lesson_number) from public.get_course_lessons('c1000000-0000-0000-0000-000000000001')),
          array['done', 'open', 'locked', 'locked', 'locked'], 'E03-REQ-12: lesson 2 opens after lesson 1');
select is((select first_hanzi from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where is_next), '請假', 'the next lesson shows its first word');
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 1, 'files of the open lesson 2 are readable, lesson 5 stays closed');

-- Complete lessons 2 and 3: lessons 1-4 open, lesson 5 locked.
select public.mark_lesson_done('e0000000-0000-0000-0000-000000000002');
select public.mark_lesson_done('e0000000-0000-0000-0000-000000000003');
select is((select array_agg(state order by lesson_number) from public.get_course_lessons('c1000000-0000-0000-0000-000000000001')),
          array['done', 'done', 'done', 'open', 'locked'], 'E03-REQ-12: lessons 1-3 done, 4 open, 5 locked');
select is((select lessons_done from public.get_my_courses()), 3, 'E03-REQ-05: 3 of 5 done');

-- Another learner and teachers.
select pg_temp.as_minh();
select throws_ok($$select public.get_course_lessons('c1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'BR-06: no access, no path');
select throws_ok($$select public.mark_lesson_done('e0000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'BR-06: no access, no completion');
select is((select count(*)::int from public.lesson_completions), 0, 'a learner reads only own completions');
select pg_temp.as_ha();
select throws_ok($$select public.mark_lesson_done('e0000000-0000-0000-0000-000000000001')$$, '42501', 'FORBIDDEN', 'INV-3: a teacher cannot complete a lesson');
select is((select count(*)::int from public.lesson_completions), 3, 'a teacher of the center reads the completions');
select pg_temp.as_bich();
select is((select count(*)::int from public.lesson_completions), 0, 'another center reads none');

-- E03-REQ-15: a lesson inserted before the furthest completed one opens; nothing closes (BR-14a).
select pg_temp.as_ha();
insert into ids select 'new1', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Inserted early');
select public.save_lesson_notes((select v from ids where k = 'new1'),
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"x"}]}]}'::jsonb, 0);
select public.set_lesson_status((select v from ids where k = 'new1'), 'published');
reset role;
update public.lessons set position = 15 where id = (select v from ids where k = 'new1');
select pg_temp.as_lan();
select is((select array_agg(name || ':' || state order by lesson_number) from public.get_course_lessons('c1000000-0000-0000-0000-000000000001')),
          array['Bai 1:done', 'Inserted early:open', 'Bai 2:done', 'Bai 3:done', 'Bai 4:open', 'Bai 5:locked'], 'E03-REQ-15: an earlier lesson opens, lesson 4 stays open');

-- E03-REQ-16: a lesson inserted right after the furthest completed lesson locks the later ones.
reset role;
update public.lessons set position = 35 where id = (select v from ids where k = 'new1');
select pg_temp.as_lan();
select is((select array_agg(name || ':' || state order by lesson_number) from public.get_course_lessons('c1000000-0000-0000-0000-000000000001')),
          array['Bai 1:done', 'Bai 2:done', 'Bai 3:done', 'Inserted early:open', 'Bai 4:locked', 'Bai 5:locked'], 'E03-REQ-16: the new next lesson locks later ones');
select is((select name from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where is_next), 'Inserted early', 'the inserted lesson is next');

-- E03-REQ-20: hide, show, move and add a question: the completion stays.
select pg_temp.as_ha();
select public.set_lesson_status('e0000000-0000-0000-0000-000000000002', 'hidden');
select is((select count(*)::int from public.lesson_completions where lesson_id = 'e0000000-0000-0000-0000-000000000002'), 1, 'E03-REQ-20: hiding keeps the completion');
select public.set_lesson_status('e0000000-0000-0000-0000-000000000002', 'published');
select public.save_question('e0000000-0000-0000-0000-000000000002', null, 'Q?', '["a","b"]'::jsonb, 0);
select pg_temp.as_lan();
select is((select state from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_id = 'e0000000-0000-0000-0000-000000000002'), 'done', 'E03-REQ-20: a later question never undoes a completion');
select is(public.mark_lesson_done('e0000000-0000-0000-0000-000000000002') is not null, true, 'a completed lesson with a question still answers with its date');

-- Moving a completed lesson to the end opens every lesson (Thành, 2026-12-24).
reset role;
update public.lessons set position = 99 where id = 'e0000000-0000-0000-0000-000000000001';
select pg_temp.as_lan();
select is((select count(*)::int from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where state = 'locked'), 0, 'moving a completed lesson to the end opens all lessons');

-- E03-REQ-22: a lesson with questions is refused.
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000004', null, 'Q4?', '["a","b"]'::jsonb, 1);
select pg_temp.as_lan();
select throws_ok($$select public.mark_lesson_done('e0000000-0000-0000-0000-000000000004')$$, '55000', 'LESSON_HAS_QUESTIONS', 'E03-REQ-22: a lesson with questions cannot be marked done');

-- E03-REQ-08: all done leaves no next lesson.
select public.mark_lesson_done('e0000000-0000-0000-0000-000000000005');
select public.mark_lesson_done((select v from ids where k = 'new1'));
reset role;
insert into public.lesson_completions (center_id, account_id, lesson_id)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000004');
select pg_temp.as_lan();
select is((select count(*)::int from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where is_next), 0, 'E03-REQ-08: every lesson done, none is next');

-- INV-4: after the end date the course keeps its progress but closes.
reset role;
update public.enrollments set access_end_date = current_date - 1 where account_id = 'a2000000-0000-0000-0000-000000000001';
select pg_temp.as_lan();
select is((select is_expired from public.get_my_courses()), true, 'INV-4: the course is expired');
select is((select lessons_done from public.get_my_courses()), 6, 'E03-REQ-04: an expired course keeps its progress');
select throws_ok($$select public.get_course_lessons('c1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'INV-4: an expired course has no path');

select * from finish();
rollback;
