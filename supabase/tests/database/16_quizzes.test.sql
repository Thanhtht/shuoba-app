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

-- Lan studies Course 1. Minh's access ended yesterday.
insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date) values
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001',
   'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date + 90),
  ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000002',
   'c1000000-0000-0000-0000-000000000001', 'd1000000-0000-0000-0000-000000000001', current_date - 1);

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
create temp table keys (question_id uuid primary key, correct_answer_id text);
grant all on keys to public;

-- Three published lessons in order: 5 questions, 49 questions, 2 questions.
insert into public.lessons (id, center_id, course_id, name, position, status, first_published_at)
select ('e0000000-0000-0000-0000-00000000000' || n)::uuid, 'aaaaaaaa-0000-0000-0000-00000000000a',
       'c1000000-0000-0000-0000-000000000001', 'Bai ' || n, n * 10, 'published', now()
from generate_series(1, 3) n;

select pg_temp.as_ha();
-- Questions as the teacher saves them: the explanation is optional (E04-REQ-01, 02).
select public.save_question('e0000000-0000-0000-0000-000000000001', null, 'Cau ' || n, '["dung","sai 1","sai 2"]'::jsonb, 0,
                            case when n = 1 then 'Giai thich 1' end)
from generate_series(1, 5) n;
select public.save_question('e0000000-0000-0000-0000-000000000002', null, 'Cau ' || n, '["dung","sai"]'::jsonb, 1) from generate_series(1, 49) n;
select public.save_question('e0000000-0000-0000-0000-000000000003', null, 'Cau ' || n, '["dung","sai"]'::jsonb, 0) from generate_series(1, 2) n;
reset role;
insert into keys select question_id, correct_answer_id from public.question_answer_keys;

create or replace function pg_temp.refresh_keys() returns void language sql security definer as $$
  delete from keys; insert into keys select question_id, correct_answer_id from public.question_answer_keys $$;
grant execute on function pg_temp.refresh_keys() to public;

-- Items as the app sends them. `p_correct` of the questions are answered right; `p_reverse` shows answers backwards.
create or replace function pg_temp.mk_items(p_lesson uuid, p_correct int, p_reverse boolean default false) returns jsonb
language sql as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'question_id', t.id,
      'answer_ids', (select jsonb_agg(a ->> 'id' order by case when p_reverse then -o else o end)
                     from jsonb_array_elements(t.answers) with ordinality as e(a, o)),
      'chosen_answer_id', case when t.n <= p_correct then t.key
                               else (select a ->> 'id' from jsonb_array_elements(t.answers) a where a ->> 'id' <> t.key limit 1) end
    ) order by t.n), '[]'::jsonb)
  from (select q.id, q.answers, k.correct_answer_id as key, row_number() over (order by q.position) as n
        from public.questions q join keys k on k.question_id = q.id where q.lesson_id = p_lesson) t
$$;
grant execute on function pg_temp.mk_items(uuid, int, boolean) to public;

select plan(57);

select pg_temp.as_lan();
-- E04-REQ-03: nothing about a correct answer or an explanation before submission.
select ok(public.get_lesson_content('e0000000-0000-0000-0000-000000000001')::text !~ 'correct|Giai thich|explanation', 'E04-REQ-03: lesson content has no correct answer and no explanation');
select is(public.get_lesson_content('e0000000-0000-0000-0000-000000000001') -> 'quiz', '{"attempt_count": 0, "best_score_percent": null}'::jsonb, 'quiz status before any attempt');
select is((select count(*)::int from public.question_answer_keys), 0, 'BR-09: a learner reads no answer key (explanation included)');
select throws_ok($$select * from public.quiz_attempts$$, '42501', null, 'AD-43: no direct read of attempts');
select throws_ok($$insert into public.quiz_attempts (center_id, account_id, lesson_id, submission_id, correct_count, total_count, score_percent, passed, completed_lesson, completed_course, items) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'a2000000-0000-0000-0000-000000000001', 'e0000000-0000-0000-0000-000000000001', gen_random_uuid(), 5, 5, 100, true, true, false, '[]')$$, '42501', null, 'AD-43: no direct insert of an attempt');
select is(public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000001'), null, 'no attempt, no latest attempt');

-- E04-REQ-18: a locked lesson cannot be submitted.
select throws_ok(format($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), %L::jsonb)$$, '[]'), '55000', 'LESSON_LOCKED', 'E04-REQ-18: a locked lesson is refused');
select throws_ok($$select public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000003')$$, '55000', 'LESSON_LOCKED', 'a locked lesson gives no attempt');

-- E04-REQ-08: every question needs an answer.
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), (select jsonb_set(pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 5), '{0,chosen_answer_id}', 'null')))$$, '22023', 'BAD_REQUEST', 'E04-REQ-08: an unanswered question is refused');
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), (select jsonb_build_array(pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 5) -> 0)))$$, '55000', 'QUESTIONS_CHANGED', 'a missing question counts as changed questions');
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), (select jsonb_set(pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 5), '{0,chosen_answer_id}', '"not-an-answer"')))$$, '22023', 'BAD_REQUEST', 'an answer that is not offered is refused');

-- E04-REQ-12, 20: 3 of 5 is 60%: not passed, nothing completed.
insert into ids values ('s1', gen_random_uuid());
create temp table results (k text primary key, r jsonb);
grant all on results to public;
insert into results select 'fail', public.submit_quiz('e0000000-0000-0000-0000-000000000001', (select v from ids where k = 's1'), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 3));
select is((select r ->> 'score_percent' from results where k = 'fail'), '60', 'E04-REQ-12: 3 of 5 is 60%');
select is((select (r ->> 'passed')::boolean from results where k = 'fail'), false, 'E04-REQ-20: not passed');
select is((select (r ->> 'completed_lesson')::boolean from results where k = 'fail'), false, 'E04-REQ-20: lesson not completed');
select is((select state from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_number = 2), 'locked', 'the next lesson stays locked');
-- E04-REQ-27, 13: the result holds each question as shown, the correct answer and the explanation.
select is((select r -> 'items' -> 0 ->> 'explanation' from results where k = 'fail'), 'Giai thich 1', 'E04-REQ-27: the explanation is in the result');
select is((select jsonb_typeof(r -> 'items' -> 1 -> 'explanation') from results where k = 'fail'), 'null', 'E04-REQ-02: no explanation, none shown');
select is((select count(*)::int from jsonb_array_elements((select r -> 'items' from results where k = 'fail')) i where i ->> 'chosen_answer_id' = i ->> 'correct_answer_id'), 3, 'the stored copy marks 3 correct answers');

-- E04-REQ-15: the same submission twice is one attempt and the same result.
select is(public.submit_quiz('e0000000-0000-0000-0000-000000000001', (select v from ids where k = 's1'), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 3)), (select r from results where k = 'fail'), 'E04-REQ-15: the same submission returns the same result');
reset role;
select is((select count(*)::int from public.quiz_attempts), 1, 'E04-REQ-15: one attempt stored');
select throws_ok($$update public.quiz_attempts set score_percent = 100$$, '55000', null, 'AD-43: an attempt never changes');
select throws_ok($$delete from public.quiz_attempts$$, '55000', null, 'AD-43: an attempt is never deleted');
select pg_temp.as_lan();

-- E04-REQ-10: later attempts may show the answers in another order; grading goes by id. 4 of 5 passes (E04-REQ-20).
insert into results select 'pass', public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 4, true));
select is((select (r ->> 'passed')::boolean from results where k = 'pass'), true, 'E04-REQ-20: 4 of 5 passes');
select is((select r ->> 'score_percent' from results where k = 'pass'), '80', '80%');
select is((select (r ->> 'completed_lesson')::boolean from results where k = 'pass'), true, 'the pass completes the lesson');
select is((select (r ->> 'completed_course')::boolean from results where k = 'pass'), false, 'the course is not finished yet');
select is((select r -> 'items' -> 0 -> 'answers' -> 0 ->> 'text' from results where k = 'pass'), 'sai 2', 'the copy keeps the order the learner saw');
select is((select state from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_number = 2), 'open', 'E04-REQ-20: the next lesson opens');
select is((select r ->> 'attempt_count' from results where k = 'pass'), '2', 'two attempts');

-- E04-REQ-29: a lower score later keeps best score and completion; E04-REQ-25: no new completion.
insert into results select 'low', public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 2));
select is((select r ->> 'best_score_percent' from results where k = 'low'), '80', 'E04-REQ-29: the best score does not drop');
select is((select state from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_number = 1), 'done', 'E04-REQ-29: the lesson stays completed');
select is((select best_score_percent from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_number = 1), 80, 'E04-REQ-31: the course path shows the best score');
select is((select best_score_percent from public.get_course_lessons('c1000000-0000-0000-0000-000000000001') where lesson_number = 2), null, 'no attempt, no score');
insert into results select 'again', public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 5));
select is((select (r ->> 'completed_lesson')::boolean from results where k = 'again'), false, 'E04-REQ-25: a pass of a completed lesson is not a new completion');
select is((select (r ->> 'attempt_id') from public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000001') r), (select r ->> 'attempt_id' from results where k = 'again'), 'E04-REQ-30: the latest attempt is returned');
select is(public.get_lesson_content('e0000000-0000-0000-0000-000000000001') -> 'quiz', '{"attempt_count": 4, "best_score_percent": 100}'::jsonb, 'E04-REQ-30: quiz status in the lesson content');

-- E04-REQ-21, 22: 39 of 49 is 79.59%: shown 79, not passed. 40 of 49 passes.
insert into results select 'close', public.submit_quiz('e0000000-0000-0000-0000-000000000002', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000002', 39));
select is((select r ->> 'score_percent' from results where k = 'close'), '79', 'E04-REQ-22: 39 of 49 shows 79');
select is((select (r ->> 'passed')::boolean from results where k = 'close'), false, 'E04-REQ-21: 79.59% is not 80%');
insert into results select 'ok49', public.submit_quiz('e0000000-0000-0000-0000-000000000002', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000002', 40));
select is((select (r ->> 'passed')::boolean from results where k = 'ok49'), true, 'E04-REQ-21: 40 of 49 passes');

-- E04-REQ-16, AD-45: what changes during a quiz.
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 1'), 'Cau 1', '["dung","sai"]'::jsonb, 0, 'Ghi chu moi');
select pg_temp.as_lan();
create temp table started (items jsonb);
grant all on started to public;
select pg_temp.refresh_keys();
insert into started select pg_temp.mk_items('e0000000-0000-0000-0000-000000000003', 1);
-- a save without any change, a new explanation and a new order keep the answer ids
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 1'), 'Cau 1', '["dung","sai"]'::jsonb, 0, 'Giai thich khac');
select public.reorder_lesson_items('e0000000-0000-0000-0000-000000000003', 'questions', (select array_agg(id order by position desc) from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003'));
select pg_temp.as_lan();
select lives_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), (select items from started))$$, 'an explanation edit, an unchanged save or a new order does not refuse a submission');
-- a changed text refuses it
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 1'), 'Cau 1 (sua)', '["dung","sai"]'::jsonb, 0);
select pg_temp.as_lan();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), (select items from started))$$, '55000', 'QUESTIONS_CHANGED', 'E04-REQ-16: a changed question text refuses the submission');
-- a changed correct answer refuses it too
select pg_temp.refresh_keys();
delete from started;
insert into started select pg_temp.mk_items('e0000000-0000-0000-0000-000000000003', 1);
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 1 (sua)'), 'Cau 1 (sua)', '["dung","sai"]'::jsonb, 1);
select pg_temp.as_lan();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), (select items from started))$$, '55000', 'QUESTIONS_CHANGED', 'E04-REQ-16: a changed correct answer refuses the submission');
select is((select count(*)::int from public.lesson_completions), 2, 'E04-REQ-16: a refused or failed submission completes nothing');
-- Add a question, delete a question: both refuse a submission started before.
select pg_temp.refresh_keys();
delete from started;
insert into started select pg_temp.mk_items('e0000000-0000-0000-0000-000000000003', 2);
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', null, 'Cau 3', '["a","b"]'::jsonb, 0);
select pg_temp.as_lan();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), (select items from started))$$, '55000', 'QUESTIONS_CHANGED', 'E04-REQ-16: an added question refuses a running quiz');
select pg_temp.as_ha();
select public.delete_question((select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 3'));
select pg_temp.as_lan();
select pg_temp.refresh_keys();
delete from started;
insert into started select pg_temp.mk_items('e0000000-0000-0000-0000-000000000003', 2);
select pg_temp.as_ha();
select public.delete_question((select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000003' and text = 'Cau 2'));
select pg_temp.as_lan();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), (select items from started))$$, '55000', 'QUESTIONS_CHANGED', 'E04-REQ-16: a deleted question refuses a running quiz');
select pg_temp.as_ha();
select public.save_question('e0000000-0000-0000-0000-000000000003', null, 'Cau 2 moi', '["dung","sai"]'::jsonb, 0, 'Vi sao');
select pg_temp.as_lan();

-- E04-REQ-32: editing or deleting questions leaves earlier attempts as they were.
select is((select r from public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000001') r) -> 'items' -> 0 ->> 'text', 'Cau 1', 'E04-REQ-32: the stored copy keeps the old text');
select is((select count(*)::int from jsonb_array_elements(public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000003') -> 'items')), 2, 'E04-REQ-32: the attempt of lesson 3 keeps both questions that were deleted');

-- E04-REQ-24: passing the last uncompleted lesson finishes the course.
select pg_temp.refresh_keys();
insert into results select 'last', public.submit_quiz('e0000000-0000-0000-0000-000000000003', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000003', 2));
select is((select (r ->> 'completed_course')::boolean from results where k = 'last'), true, 'E04-REQ-24: the course is finished');
select is((select (r ->> 'completed_lesson')::boolean from results where k = 'last'), true, 'E04-REQ-23: lesson 3 is newly completed');

-- Access: no course access, expired access, teachers.
select pg_temp.as_minh();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), pg_temp.mk_items('e0000000-0000-0000-0000-000000000001', 5))$$, 'P0002', 'NOT_FOUND', 'E04-REQ-18, INV-4: expired access is refused');
select throws_ok($$select public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000001')$$, 'P0002', 'NOT_FOUND', 'E04-REQ-19: another learner cannot read an attempt');
select pg_temp.as_ha();
select throws_ok($$select public.submit_quiz('e0000000-0000-0000-0000-000000000001', gen_random_uuid(), '[]')$$, '42501', 'FORBIDDEN', 'INV-3: a teacher cannot submit a quiz');
select throws_ok($$select public.get_latest_quiz_attempt('e0000000-0000-0000-0000-000000000001')$$, '42501', 'FORBIDDEN', 'a teacher cannot read learner attempts through the learner function');
select throws_ok($$select * from public.quiz_attempts$$, '42501', null, 'a teacher has no direct access either');
select is(public.get_lesson_content('e0000000-0000-0000-0000-000000000001') -> 'quiz', 'null'::jsonb, 'a teacher gets no quiz status');

-- Explanations: null keeps, an empty text removes (E04-REQ-01).
select public.save_question('e0000000-0000-0000-0000-000000000001', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000001' and text = 'Cau 1'), 'Cau 1', '["dung","sai 1","sai 2"]'::jsonb, 0);
select is((select k.explanation from public.question_answer_keys k join public.questions q on q.id = k.question_id where q.lesson_id = 'e0000000-0000-0000-0000-000000000001' and q.text = 'Cau 1'), 'Giai thich 1', 'a null explanation keeps the stored text');
select public.save_question('e0000000-0000-0000-0000-000000000001', (select id from public.questions where lesson_id = 'e0000000-0000-0000-0000-000000000001' and text = 'Cau 1'), 'Cau 1', '["dung","sai 1","sai 2"]'::jsonb, 0, '   ');
select is((select k.explanation from public.question_answer_keys k join public.questions q on q.id = k.question_id where q.lesson_id = 'e0000000-0000-0000-0000-000000000001' and q.text = 'Cau 1'), null, 'an empty explanation removes the text');
select * from finish();
rollback;
