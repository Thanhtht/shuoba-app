-- E02 story 2: lesson videos: size limit, private storage, resumable upload life cycle, replace, delete, publish guard.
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

select plan(48);

-- BR-08: the bucket is private, MP4 only, 50 MB on the free plan. (Read as the database owner: app roles cannot read bucket rows.)
select is((select public from storage.buckets where id = 'lesson-videos'), false, 'BR-07: the video bucket is private');
select is((select allowed_mime_types from storage.buckets where id = 'lesson-videos'), array['video/mp4'], 'BR-08: only MP4 is allowed');

select pg_temp.as_ha();
insert into ids select 'l1', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 1');
insert into ids select 'l2', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 2');
select is(public.get_video_size_limit(), 52428800::bigint, 'BR-08: the limit is 50 MB on the free plan');

-- E02-REQ-29: the server refuses a file above the limit and a bad request.
select throws_ok(format($$select * from public.start_video_upload(%L, 'Big', 'lecture', 52428801)$$, (select v from ids where k = 'l1')),
  '23514', 'VIDEO_TOO_LARGE', 'E02-REQ-29: a file above the limit is refused by the server');
select throws_ok(format($$select * from public.start_video_upload(%L, '  ', 'lecture', 1000)$$, (select v from ids where k = 'l1')),
  '22023', 'BAD_REQUEST', 'an empty title is refused');
select throws_ok(format($$select * from public.start_video_upload(%L, 'T', 'lecture', 0)$$, (select v from ids where k = 'l1')),
  '22023', 'BAD_REQUEST', 'an empty file is refused');

-- E02-REQ-25: start, store, finish.
insert into ids select 'u1', upload_id from public.start_video_upload((select v from ids where k = 'l1'), '  Phan 1  ', 'lecture', 1000);
select is((select count(*)::int from public.video_uploads where lesson_id = (select v from ids where k = 'l1')), 1, 'E02-REQ-25: an upload row exists');
select is((select file_path from public.video_uploads where id = (select v from ids where k = 'u1')),
  'aaaaaaaa-0000-0000-0000-00000000000a/c1000000-0000-0000-0000-000000000001/' || (select v from ids where k = 'l1') || '/' || (select v from ids where k = 'u1') || '.mp4',
  'AD-31: the file name is new for every upload: center/course/lesson/upload.mp4');

-- Storage insert policy: only the file named by an open upload row, only by a teacher of the center.
select lives_ok(format($$insert into storage.objects (bucket_id, name) values ('lesson-videos', %L)$$,
  (select file_path from public.video_uploads where id = (select v from ids where k = 'u1'))), 'a teacher stores the file of an open upload');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('lesson-videos', 'aaaaaaaa-0000-0000-0000-00000000000a/c1000000-0000-0000-0000-000000000001/f0000000-0000-0000-0000-000000000009/x.mp4')$$,
  '42501', null, 'a file without an upload row is refused');
select pg_temp.as_lan();
select throws_ok(format($$insert into storage.objects (bucket_id, name) values ('lesson-videos', %L)$$,
  (select file_path from public.video_uploads where id = (select v from ids where k = 'u1'))), '42501', null, 'a learner cannot store a video');

-- E02-REQ-37 and the upload list.
select pg_temp.as_ha();
select throws_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')),
  '23514', 'UPLOAD_IN_PROGRESS', 'E02-REQ-37: publishing during an upload is refused');
select is((select file_stored from public.list_video_uploads((select v from ids where k = 'l1')) limit 1), true, 'E02-REQ-64: the list says the file was stored, the page can finish it');

select is(public.finish_video_upload((select v from ids where k = 'u1'), 365) is not null, true, 'E02-REQ-25: the upload is finished');
insert into ids select 'v1', id from public.videos where lesson_id = (select v from ids where k = 'l1');
select is((select title || '|' || kind || '|' || position || '|' || duration_seconds from public.videos where id = (select v from ids where k = 'v1')), 'Phan 1|lecture|1|365', 'E02-REQ-25: title trimmed, first position, duration saved');
select is((select count(*)::int from public.video_uploads where lesson_id = (select v from ids where k = 'l1')), 0, 'the upload row is gone after finishing');

-- A lesson with only a video can be published (E02-REQ-10 counts videos).
select lives_ok(format($$select public.set_lesson_status(%L, 'published')$$, (select v from ids where k = 'l1')), 'E02-REQ-09: a lesson with a video is published');

-- finish without a stored file.
insert into ids select 'u2', upload_id from public.start_video_upload((select v from ids where k = 'l1'), 'Phan 2', 'situation', 2000);
select throws_ok(format($$select public.finish_video_upload(%L)$$, (select v from ids where k = 'u2')), '23514', 'VIDEO_FILE_MISSING', 'finishing without a stored file is refused');
select is((select file_stored from public.list_video_uploads((select v from ids where k = 'l1')) limit 1), false, 'E02-REQ-64: an unfinished upload is listed as not stored');

-- E02-REQ-28/64: cancel removes the row and queues the file.
select lives_ok(format($$select public.cancel_video_upload(%L)$$, (select v from ids where k = 'u2')), 'E02-REQ-64: Huỷ cancels the upload');
select is((select count(*)::int from public.video_uploads where id = (select v from ids where k = 'u2')), 0, 'the cancelled upload row is gone');
reset role;
select is((select count(*)::int from public.files_to_delete where bucket = 'lesson-videos'), 1, 'the file of the cancelled upload is queued for deletion');
select pg_temp.as_ha();

-- E02-REQ-64: an upload older than 24 hours no longer blocks, and is cleaned up.
insert into ids select 'u3', upload_id from public.start_video_upload((select v from ids where k = 'l1'), 'Old', 'lecture', 500);
reset role;
update public.video_uploads set created_at = now() - interval '25 hours' where id = (select v from ids where k = 'u3');
select is(public.lesson_has_upload_in_progress((select v from ids where k = 'l1')), false, 'E02-REQ-37: an upload older than 24 hours does not block');
select is(public.queue_stale_video_uploads('aaaaaaaa-0000-0000-0000-00000000000a'), 1, 'content-cleanup queues the file of a stale upload');
select is((select count(*)::int from public.video_uploads where id = (select v from ids where k = 'u3')), 0, 'the stale upload row is removed');

-- Order, edit, second video.
select pg_temp.as_ha();
insert into ids select 'u4', upload_id from public.start_video_upload((select v from ids where k = 'l1'), 'Tinh huong', 'situation', 700);
reset role;
insert into storage.objects (bucket_id, name) select 'lesson-videos', file_path from public.video_uploads where id = (select v from ids where k = 'u4');
select pg_temp.as_ha();
select public.finish_video_upload((select v from ids where k = 'u4'));
insert into ids select 'v2', id from public.videos where title = 'Tinh huong';
select is((select position from public.videos where id = (select v from ids where k = 'v2')), 2, 'a second video goes to the end');
select lives_ok(format($$select public.reorder_lesson_items(%L, 'videos', array[%L, %L]::uuid[])$$, (select v from ids where k = 'l1'), (select v from ids where k = 'v2'), (select v from ids where k = 'v1')), 'E02-REQ-32: the order is saved');
select is((select array_agg(title order by position) from public.videos where lesson_id = (select v from ids where k = 'l1')), array['Tinh huong', 'Phan 1'], 'E02-REQ-32: the new order applies at once');
select throws_ok(format($$select public.reorder_lesson_items(%L, 'videos', array[%L]::uuid[])$$, (select v from ids where k = 'l1'), (select v from ids where k = 'v1')), '23514', 'ORDER_CHANGED', 'a stale order is refused');
select lives_ok(format($$update public.videos set title = 'Phan 1 (sua)', kind = 'situation' where id = %L$$, (select v from ids where k = 'v1')), 'E02-REQ-32: a teacher edits title and type');
select throws_ok(format($$update public.videos set file_path = 'x' where id = %L$$, (select v from ids where k = 'v1')), '42501', null, 'the file path cannot be edited directly');

-- E02-REQ-33, 34: replace keeps title and position, deletes the old file; a failed replacement keeps the old file.
reset role;
select pg_temp.as_ha();
create temp table paths (k text primary key, v text);
grant all on paths to public;
insert into paths select 'v1_old', file_path from public.videos where id = (select v from ids where k = 'v1');
insert into ids select 'u5', upload_id from public.start_video_upload((select v from ids where k = 'l1'), 'ignored', 'lecture', 900, (select v from ids where k = 'v1'));
select is((select title || '|' || kind from public.video_uploads where id = (select v from ids where k = 'u5')), 'Phan 1 (sua)|situation', 'E02-REQ-33: a replacement keeps the title and type of the video');
select lives_ok(format($$select public.cancel_video_upload(%L)$$, (select v from ids where k = 'u5')), 'E02-REQ-34: a cancelled replacement');
select is((select file_path from public.videos where id = (select v from ids where k = 'v1')), (select v from paths where k = 'v1_old'), 'E02-REQ-34: the old file stays after a cancelled replacement');
insert into ids select 'u6', upload_id from public.start_video_upload((select v from ids where k = 'l1'), 'ignored', 'lecture', 950, (select v from ids where k = 'v1'));
reset role;
insert into storage.objects (bucket_id, name) select 'lesson-videos', file_path from public.video_uploads where id = (select v from ids where k = 'u6');
delete from public.files_to_delete;
select pg_temp.as_ha();
select public.finish_video_upload((select v from ids where k = 'u6'), 120);
select is((select position || '|' || title || '|' || size_bytes from public.videos where id = (select v from ids where k = 'v1')), '2|Phan 1 (sua)|950', 'E02-REQ-33: the replacement keeps title and position');
reset role;
select is((select array_agg(path) from public.files_to_delete where bucket = 'lesson-videos'), array[(select v from paths where k = 'v1_old')], 'E02-REQ-33: the old file is queued for deletion');
select pg_temp.as_ha();

-- Reading (BR-07, AD-27): a learner reads a published lesson's videos; a draft's not; another center never.
select pg_temp.as_lan();
select is(jsonb_array_length(public.get_lesson_content((select v from ids where k = 'l1')) -> 'videos'), 2, 'E02-REQ-36: a learner of the course gets the video records of a published lesson');
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-videos'), 3, 'BR-07: a learner reads the stored files of a published lesson (the replaced file stays until content-cleanup runs)');
select pg_temp.as_minh();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-videos'), 0, 'BR-07: a learner without access reads no video file');
select is((select count(*)::int from public.videos), 0, 'BR-06: a learner without access reads no video record');
select pg_temp.as_bich();
select is((select count(*)::int from storage.objects where bucket_id = 'lesson-videos'), 0, 'AD-17: another center reads no video file');
select throws_ok(format($$select * from public.start_video_upload(%L, 'X', 'lecture', 10)$$, (select v from ids where k = 'l2')), 'P0002', 'NOT_FOUND', 'AD-17: another center cannot start an upload');

-- E02-REQ-35, 17: delete is final; the last content of a published lesson stays.
select pg_temp.as_ha();
select lives_ok(format($$select public.delete_video(%L)$$, (select v from ids where k = 'v2')), 'E02-REQ-35: a video is deleted');
select throws_ok(format($$select public.delete_video(%L)$$, (select v from ids where k = 'v1')), '23514', 'LAST_CONTENT', 'E02-REQ-17: the last content of a published lesson cannot be deleted');
select public.set_lesson_status((select v from ids where k = 'l1'), 'hidden');
select throws_ok(format($$select public.delete_video(%L)$$, (select v from ids where k = 'v1')), '23514', 'LAST_CONTENT', 'E02-REQ-17: also while the lesson is hidden');

-- A draft lesson loses its videos and queues their files.
insert into ids select 'u7', upload_id from public.start_video_upload((select v from ids where k = 'l2'), 'D', 'lecture', 100);
reset role;
insert into storage.objects (bucket_id, name) select 'lesson-videos', file_path from public.video_uploads where id = (select v from ids where k = 'u7');
select pg_temp.as_ha();
select public.finish_video_upload((select v from ids where k = 'u7'));
select lives_ok(format($$select public.delete_draft_lesson(%L)$$, (select v from ids where k = 'l2')), 'E02-REQ-13: a draft with a video is deleted');
reset role;
select is((select count(*)::int from public.videos where lesson_id = (select v from ids where k = 'l2')), 0, 'the videos of a deleted draft are gone');
select is((select count(*)::int from public.files_to_delete where path like '%/' || (select v from ids where k = 'l2') || '/%'), 1, 'the video file of a deleted draft is queued');

select * from finish();
rollback;
