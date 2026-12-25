-- E03 story 3: get_review_words() returns only words of lessons that are not locked (E03-REQ-48), nothing for hidden, draft or other courses (BR-06), and writes nothing (E03-REQ-57).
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

-- Fixtures: lessons 1-5 published in order, 6 hidden, 7 draft. Words in lessons 1, 2, 6 and 7 (lesson 1 has two).
insert into public.lessons (id, center_id, course_id, name, position, status, first_published_at)
select ('e0000000-0000-0000-0000-00000000000' || n)::uuid, 'aaaaaaaa-0000-0000-0000-00000000000a',
       'c1000000-0000-0000-0000-000000000001', 'Bai ' || n, n * 10,
       case when n <= 5 then 'published' when n = 6 then 'hidden' else 'draft' end::public.lesson_status,
       case when n <= 6 then now() end
from generate_series(1, 7) n;
insert into public.vocabulary_items (center_id, lesson_id, position, hanzi, pinyin, meanings)
select 'aaaaaaaa-0000-0000-0000-00000000000a', ('e0000000-0000-0000-0000-00000000000' || l)::uuid, p, h, 'py' || h, ('{"vi":"nghia ' || h || '"}')::jsonb
from (values (1, 1, '請假'), (1, 2, '生病'), (2, 1, '明天'), (6, 1, '隱藏'), (7, 1, '草稿')) as t(l, p, h);

select plan(10);

select pg_temp.as_lan();
select is((select array_agg(hanzi order by hanzi) from public.get_review_words('c1000000-0000-0000-0000-000000000001')),
          (select array_agg(h order by h) from (values ('請假'), ('生病')) x(h)), 'E03-REQ-48: only words of the open lesson 1 are returned');
select is((select meaning from public.get_review_words('c1000000-0000-0000-0000-000000000001') where hanzi = '請假'), 'nghia 請假', 'the Vietnamese meaning is returned');
select is((select audio_status::text from public.get_review_words('c1000000-0000-0000-0000-000000000001') where hanzi = '請假'), 'pending', 'the audio status is returned');

-- Completing lesson 1 opens lesson 2: its word joins, hidden and draft lessons never do.
select public.mark_lesson_done('e0000000-0000-0000-0000-000000000001');
select is((select count(*)::int from public.get_review_words('c1000000-0000-0000-0000-000000000001')), 3, 'E03-REQ-48: words of done and open lessons are returned');
select is((select count(*)::int from public.get_review_words('c1000000-0000-0000-0000-000000000001') where hanzi in ('隱藏', '草稿')), 0, 'hidden and draft lessons give no word');

-- E03-REQ-57: a review reads only; the completions stay as they were.
select is((select count(*)::int from public.lesson_completions), 1, 'E03-REQ-57: reading words changes no completion');

-- Other learners and teachers.
select pg_temp.as_minh();
select throws_ok($$select public.get_review_words('c1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'BR-06: no enrollment, no words');
select pg_temp.as_ha();
select throws_ok($$select public.get_review_words('c1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'a teacher uses the preview, not the learner review');

-- An empty course returns no rows, not an error.
reset role;
insert into public.enrollments (center_id, account_id, course_id, access_end_date)
values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001', 'c1000000-0000-0000-0000-000000000002', current_date + 30);
select pg_temp.as_lan();
select is((select count(*)::int from public.get_review_words('c1000000-0000-0000-0000-000000000002')), 0, 'E03-REQ-56: a course without words returns no row');

-- INV-4: an expired course is closed.
reset role;
update public.enrollments set access_end_date = current_date - 1 where course_id = 'c1000000-0000-0000-0000-000000000001';
select pg_temp.as_lan();
select throws_ok($$select public.get_review_words('c1000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'INV-4: an expired course has no review');

select * from finish();
rollback;
