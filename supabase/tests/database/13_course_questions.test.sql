-- E02 story 4: questions: valid and invalid saves, answer key kept apart (BR-09), order, delete, center separation.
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

select plan(38);

select pg_temp.as_ha();
insert into ids select 'l1', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 1');
insert into ids select 'l2', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 2');

-- E02-REQ-54: the server refuses an invalid question and saves nothing.
select throws_ok(format($$select public.save_question(%L, null, '  ', '["a","b"]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: an empty question text is refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["a"]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: one answer is refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["a","b","c","d","e"]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: five answers are refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["a"," "]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: an empty answer is refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["Tổ trưởng","  tổ   TRƯỞNG "]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: equal answers are refused, ignoring case and spaces');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["a","b"]', null)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: no correct answer is refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '["a","b"]', 2)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'E02-REQ-54: a correct answer outside the list is refused');
select throws_ok(format($$select public.save_question(%L, null, 'Q?', '[1,2]', 0)$$, (select v from ids where k = 'l1')), '23514', 'QUESTION_INVALID', 'answers that are not texts are refused');
select is((select count(*)::int from public.questions), 0, 'a refused question saves nothing');

-- E02-REQ-53: a question with 4 answers and one correct answer.
insert into ids select 'q1', public.save_question((select v from ids where k = 'l1'), null, ' Nghe và chọn nghĩa đúng ',
  '["Tổ trưởng ở đâu?","Tôi muốn xin nghỉ.","Ngày mai mấy giờ vào ca?","Máy này bị hỏng."]', 2);
insert into ids select 'q2', public.save_question((select v from ids where k = 'l1'), null, 'Câu hai?', '["Đúng","Sai"]', 1);
select is((select count(*)::int from public.questions where lesson_id = (select v from ids where k = 'l1')), 2, 'E02-REQ-53: two questions are saved');
select is((select text from public.questions where id = (select v from ids where k = 'q1')), 'Nghe và chọn nghĩa đúng', 'the question text is trimmed');
select is((select string_agg(text, '|' order by position) from public.questions where lesson_id = (select v from ids where k = 'l1')), 'Nghe và chọn nghĩa đúng|Câu hai?', 'new questions go to the end');
select is((select correct_answer_id from public.question_answer_keys where question_id = (select v from ids where k = 'q1')),
  (select answers -> 2 ->> 'id' from public.questions where id = (select v from ids where k = 'q1')), 'the key points to the third answer');

-- E02-REQ-56 / AD-29: the lesson content never holds a correct answer.
select is(jsonb_array_length(public.get_lesson_content((select v from ids where k = 'l1')) -> 'questions'), 2, 'get_lesson_content returns the questions');
select ok(public.get_lesson_content((select v from ids where k = 'l1'))::text !~* 'correct', 'AD-29: the content holds no correct-answer field');
select ok(not (public.get_lesson_content((select v from ids where k = 'l1')) -> 'questions' -> 0 ? 'correct_answer_id'), 'AD-29: a question has no key field');

-- A teacher can read the keys of the own center.
select is((select count(*)::int from public.question_answer_keys), 2, 'a teacher reads the answer keys of the center');

-- E02-REQ-55: edit in place keeps the position; the key follows.
select lives_ok(format($$select public.save_question(%L, %L, 'Câu một (sửa)', '["A","B","C"]', 0)$$, (select v from ids where k = 'l1'), (select v from ids where k = 'q1')), 'E02-REQ-55: edit a question');
select is((select jsonb_array_length(answers) from public.questions where id = (select v from ids where k = 'q1')), 3, 'the answers are replaced');
select is((select correct_answer_id from public.question_answer_keys where question_id = (select v from ids where k = 'q1')),
  (select answers -> 0 ->> 'id' from public.questions where id = (select v from ids where k = 'q1')), 'the key follows the edit');
select is((select count(*)::int from public.question_answer_keys), 2, 'editing keeps one key per question');
select is((select position from public.questions where id = (select v from ids where k = 'q1')), 1, 'the position is unchanged');

-- E02-REQ-55: order in one step.
select throws_ok(format($$select public.reorder_lesson_items(%L, 'questions', array[%L]::uuid[])$$, (select v from ids where k = 'l1'), (select v from ids where k = 'q1')), '23514', 'ORDER_CHANGED', 'an order that misses a question is refused');
select lives_ok(format($$select public.reorder_lesson_items(%L, 'questions', array[%L, %L]::uuid[])$$, (select v from ids where k = 'l1'), (select v from ids where k = 'q2'), (select v from ids where k = 'q1')), 'E02-REQ-55: questions are ordered');
select is((select string_agg(text, '|' order by position) from public.questions where lesson_id = (select v from ids where k = 'l1')), 'Câu hai?|Câu một (sửa)', 'the new order is saved');

-- Counts for the lesson list.
select is((select question_count from public.list_course_lessons('c1000000-0000-0000-0000-000000000001') where id = (select v from ids where k = 'l1')), 2, 'the lesson list counts questions');

-- A question of another lesson cannot be changed through this lesson.
select throws_ok(format($$select public.save_question(%L, %L, 'x', '["a","b"]', 0)$$, (select v from ids where k = 'l2'), (select v from ids where k = 'q1')), 'P0002', 'NOT_FOUND', 'a question of another lesson is not found');

-- Learners: a draft lesson shows nothing; a published lesson shows questions but never a key (BR-09).
select pg_temp.as_lan();
select is((select count(*)::int from public.questions), 0, 'AD-27: a learner cannot read questions of a draft lesson');
select pg_temp.as_ha();
select lives_ok(format($$select public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"xin chào"}]', 'append')$$, (select v from ids where k = 'l1')), 'a word gives the lesson content');
select lives_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), 'E02-REQ-58: a lesson with questions publishes');
select pg_temp.as_lan();
select is((select count(*)::int from public.questions), 2, 'a learner reads the questions of a published lesson');
select is((select count(*)::int from public.question_answer_keys), 0, 'E02-REQ-56: a learner reads no answer key');
select throws_ok($$select public.save_question('00000000-0000-0000-0000-000000000000', null, 'x', '["a","b"]', 0)$$, '42501', 'FORBIDDEN', 'a learner cannot write questions');

-- Another center sees and changes nothing.
select pg_temp.as_bich();
select is((select count(*)::int from public.question_answer_keys), 0, 'another center reads no answer key');
select throws_ok(format($$select public.delete_question(%L)$$, (select v from ids where k = 'q1')), 'P0002', 'NOT_FOUND', 'another center cannot delete a question');

-- E02-REQ-59 (server side): deleting questions of a published lesson is allowed, key included.
select pg_temp.as_ha();
select lives_ok(format($$select public.delete_question(%L)$$, (select v from ids where k = 'q1')), 'E02-REQ-55: a question is deleted');
select lives_ok(format($$select public.delete_question(%L)$$, (select v from ids where k = 'q2')), 'E02-REQ-59: the last question of a published lesson can go');
select is((select count(*)::int from public.question_answer_keys), 0, 'deleting a question deletes its key');

select * from finish();
rollback;
