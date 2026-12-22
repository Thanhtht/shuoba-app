-- E02 story 1: lessons, notes, one read rule, status, order, audit, center separation.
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

select plan(55);

-- Course positions: courses made before the migration, or without a position, are numbered.
select is((select position from public.courses where id = 'c1000000-0000-0000-0000-000000000001'), 1, 'E02-REQ-01: first course is number 1');
select is((select position from public.courses where id = 'c1000000-0000-0000-0000-000000000002'), 2, 'E02-REQ-01: second course is number 2');

-- E02-REQ-06: a new lesson is a draft at the end of the course.
select pg_temp.as_ha();
insert into ids select 'l1', public.create_lesson('c1000000-0000-0000-0000-000000000001', '  Bai 1  ', 'Chao hoi');
insert into ids select 'l2', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 2');
insert into ids select 'l3', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 3');
select is((select array_agg(name order by position) from public.lessons where course_id = 'c1000000-0000-0000-0000-000000000001'),
          array['Bai 1', 'Bai 2', 'Bai 3'], 'E02-REQ-06: lessons are added at the end, name trimmed');
select is((select status::text from public.lessons where id = (select v from ids where k = 'l1')), 'draft', 'E02-REQ-06: a new lesson is a draft');
select throws_ok($$select public.create_lesson('c1000000-0000-0000-0000-000000000001', '   ')$$, '22023', 'BAD_REQUEST', 'an empty lesson name is refused');

-- E02-REQ-60: teachers of another center cannot see, create or change.
select pg_temp.as_bich();
select is((select count(*)::int from public.lessons), 0, 'E02-REQ-60: center B sees no lesson of center A');
select throws_ok($$select public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Intruder')$$, 'P0002', 'NOT_FOUND', 'E02-REQ-60: center B cannot add a lesson to a course of A');
select throws_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), 'P0002', 'NOT_FOUND', 'E02-REQ-60: center B cannot publish a lesson of A');
select throws_ok(format($$select public.get_lesson_content(%L)$$, (select v from ids where k = 'l1')), 'P0002', 'NOT_FOUND', 'E02-REQ-60: center B cannot read a lesson of A');

-- E02-REQ-10: an empty lesson cannot be published.
select pg_temp.as_ha();
select throws_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), '23514', 'LESSON_EMPTY', 'E02-REQ-10: empty lesson is refused');
select is((select status::text from public.lessons where id = (select v from ids where k = 'l1')), 'draft', 'E02-REQ-10: status stays draft');

-- An editor document with only an empty paragraph is still empty.
select is(public.save_lesson_notes((select v from ids where k = 'l1'), '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb, 0), 1, 'E02-REQ-18: notes are saved (version 1)');
select throws_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), '23514', 'LESSON_EMPTY', 'E02-REQ-10: an empty editor document does not count as content');

-- Notes with text: publish works. Notes with only an image count too.
select is(public.save_lesson_notes((select v from ids where k = 'l1'),
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Xin chao"}]}]}'::jsonb, 1), 2, 'E02-REQ-18: notes saved again (version 2)');
select lives_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), 'E02-REQ-09: a lesson with notes is published');
select isnt((select first_published_at from public.lessons where id = (select v from ids where k = 'l1')), null, 'E02-REQ-14: first_published_at is set');

-- E02-REQ-63: two teachers, one notes page.
select pg_temp.as_mai();
select throws_ok(format($$select public.save_lesson_notes(%L, '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Mai"}]}]}'::jsonb, 1)$$, (select v from ids where k = 'l1')),
  '40001', 'NOTES_CHANGED', 'E02-REQ-63: a save from an old version is refused');
select is((select content #>> '{content,0,content,0,text}' from public.lesson_notes where lesson_id = (select v from ids where k = 'l1')), 'Xin chao', 'E02-REQ-63: nothing was lost silently');
select is(public.save_lesson_notes((select v from ids where k = 'l1'),
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Mai"}]}]}'::jsonb, 2), 3, 'E02-REQ-63: overwriting with the newer version works');

-- E02-REQ-17: a live lesson with only notes cannot lose them.
select throws_ok(format($$select public.save_lesson_notes(%L, '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb, 3)$$, (select v from ids where k = 'l1')),
  '23514', 'LAST_CONTENT', 'E02-REQ-17: emptying the notes of a published notes-only lesson is refused');
-- ... but a draft may be emptied.
select lives_ok(format($$select public.save_lesson_notes(%L, '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb, 0)$$, (select v from ids where k = 'l2')), 'E02-REQ-17: a draft keeps no such rule');

-- Notes must be an editor document.
select throws_ok(format($$select public.save_lesson_notes(%L, '"text"'::jsonb, 1)$$, (select v from ids where k = 'l2')), '22023', 'BAD_REQUEST', 'notes that are not an editor document are refused');

-- E02-REQ-08: learners see only published lessons of a course they may access.
select pg_temp.as_ha();
select is(public.save_lesson_notes((select v from ids where k = 'l3'),
  '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"x"}]}]}'::jsonb, 0), 1, 'notes of the third lesson saved');
select lives_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l3')), 'a second lesson is published');
select lives_ok(format($$select public.set_lesson_status(%L, 'hidden')$$, (select v from ids where k = 'l3')), 'E02-REQ-11: a published lesson is hidden');
select pg_temp.as_lan();
select is((select array_agg(name order by position) from public.lessons), array['Bai 1'], 'E02-REQ-08: Lan reads only the published lesson (draft and hidden are not returned)');
select lives_ok(format($$select public.get_lesson_content(%L)$$, (select v from ids where k = 'l1')), 'E02-REQ-08: Lan opens the published lesson');
select throws_ok(format($$select public.get_lesson_content(%L)$$, (select v from ids where k = 'l2')), 'P0002', 'NOT_FOUND', 'E02-REQ-08: Lan cannot open a draft');
select throws_ok(format($$select public.get_lesson_content(%L)$$, (select v from ids where k = 'l3')), 'P0002', 'NOT_FOUND', 'E02-REQ-08: Lan cannot open a hidden lesson');
select is((select count(*)::int from public.lesson_notes), 1, 'E02-REQ-08: Lan reads the notes of the published lesson only');
select pg_temp.as_minh();
select is((select count(*)::int from public.lessons), 0, 'BR-06: a learner without access to the course reads no lesson');

-- E02-REQ-12: no way back to draft.
select pg_temp.as_ha();
select throws_ok(format($$select public.set_lesson_status(%L, 'draft')$$, (select v from ids where k = 'l1')), '23514', 'LESSON_WAS_PUBLISHED', 'E02-REQ-12: a published lesson never returns to draft');

-- E02-REQ-13, 14: delete a never-published lesson; refuse a hidden one.
select throws_ok(format($$select public.delete_draft_lesson(%L)$$, (select v from ids where k = 'l3')), '23514', 'LESSON_WAS_PUBLISHED', 'E02-REQ-14: a hidden lesson cannot be deleted');
select lives_ok(format($$select public.delete_draft_lesson(%L)$$, (select v from ids where k = 'l2')), 'E02-REQ-13: a never-published lesson is deleted');
select is((select count(*)::int from public.lessons where id = (select v from ids where k = 'l2')), 0, 'E02-REQ-13: the lesson and its notes are gone');

-- E02-REQ-15: reorder.
select lives_ok(format($$select public.reorder_lessons('c1000000-0000-0000-0000-000000000001', array[%L, %L]::uuid[])$$, (select v from ids where k = 'l3'), (select v from ids where k = 'l1')), 'E02-REQ-15: lessons are reordered');
select throws_ok(format($$select public.reorder_lessons('c1000000-0000-0000-0000-000000000001', array[%L]::uuid[])$$, (select v from ids where k = 'l1')), '23514', 'ORDER_CHANGED', 'E02-REQ-15: an order that no longer matches is refused');

-- E02-REQ-61: audit rows name the teacher and the action.
select is((select array_agg(action order by action) from public.audit_log
           where action like 'lesson\_%' and actor_id = 'a1000000-0000-0000-0000-000000000001'),
          array['lesson_deleted', 'lesson_hidden', 'lesson_published', 'lesson_published']::text[], 'E02-REQ-61: publish, hide and delete are logged with the teacher');
select is((select count(*)::int from public.audit_log where action like 'lesson\_%' and details ? 'lesson_id' and not details ? 'course_id'), 0, 'AD-23: audit details hold ids only');

-- E02-REQ-03, 04: a hidden course keeps its learners but takes no new Lớp.
update public.courses set status = 'hidden' where id = 'c1000000-0000-0000-0000-000000000001';
select throws_ok($$insert into public.cohorts (center_id, course_id, name, end_date) values ('aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'K9', current_date + 30)$$,
  '23514', 'COURSE_HIDDEN', 'E02-REQ-03: a new Lớp cannot use a hidden course');
select pg_temp.as_lan();
select is(public.can_access_course('c1000000-0000-0000-0000-000000000001'), true, 'E02-REQ-04: an enrolled learner keeps access to a hidden course');
select pg_temp.as_ha();
update public.courses set status = 'active' where id = 'c1000000-0000-0000-0000-000000000001';
select is((select array_agg(action order by action) from public.audit_log where action like 'course\_%' and actor_id = 'a1000000-0000-0000-0000-000000000001'),
          array['course_hidden', 'course_shown']::text[], 'E02-REQ-61: hiding and showing a course are logged');

-- E02-REQ-24: reading a lesson (the preview) writes nothing.
select is((select provolatile::text from pg_proc where proname = 'get_lesson_content' and pronamespace = 'public'::regnamespace), 's', 'E02-REQ-24: get_lesson_content is read-only (STABLE)');

-- Note images (AD-27, AD-31): readable only where the lesson is readable; only teachers of the center upload.
reset role;
insert into public.lessons (id, center_id, course_id, name, position, status) values
  ('f1000000-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-00000000000a', 'c1000000-0000-0000-0000-000000000001', 'Draft with image', 9, 'draft');
insert into storage.objects (bucket_id, name) values
  ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/' || (select v from ids where k = 'l1') || '/p1.png'),
  ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/f1000000-0000-0000-0000-000000000001/p2.png');
select pg_temp.as_lan();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 1, 'AD-27: Lan reads the image of a published lesson only');
select pg_temp.as_minh();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 0, 'AD-27: a learner without access reads no image');
select pg_temp.as_bich();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 0, 'AD-17: another center reads no image');
select pg_temp.as_ha();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-images'), 2, 'a teacher reads the images of draft and published lessons');
select lives_ok($$insert into storage.objects (bucket_id, name) values ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/f1000000-0000-0000-0000-000000000001/p3.png')$$, 'a teacher uploads an image for a lesson of the center');
select pg_temp.as_lan();
select throws_ok($$insert into storage.objects (bucket_id, name) values ('lesson-images', 'aaaaaaaa-0000-0000-0000-00000000000a/f1000000-0000-0000-0000-000000000001/p4.png')$$, '42501', null, 'a learner cannot upload');
select pg_temp.as_ha();
select lives_ok($$select public.delete_draft_lesson('f1000000-0000-0000-0000-000000000001')$$, 'E02-REQ-13: a draft with images is deleted');
reset role;
select is((select count(*)::int from public.files_to_delete where path like '%/f1000000-0000-0000-0000-000000000001/%'), 2, 'E02-REQ-13: the image files of the deleted draft are queued for deletion');

-- notes_have_content: text or an image counts; empty paragraphs and empty lists do not.
select is(public.notes_have_content('{"type":"doc","content":[{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph"}]}]}]}'), false, 'an empty list is not content');
select is(public.notes_have_content('{"type":"doc","content":[{"type":"bulletList","content":[{"type":"listItem","content":[{"type":"paragraph","content":[{"type":"text","text":"a"}]}]}]}]}'), true, 'text in a list is content');
select is(public.notes_have_content('{"type":"doc","content":[{"type":"image","attrs":{"path":"a/b/c.png"}}]}'), true, 'an image is content');
select is(public.notes_have_content(null), false, 'no document is no content');

select * from finish();
rollback;
