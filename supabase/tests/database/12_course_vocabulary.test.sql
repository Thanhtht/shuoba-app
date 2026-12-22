-- E02 story 3: vocabulary: save (append, replace all), validation, audio kept or reset, recording, monthly limit, private audio bucket.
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

select plan(52);

-- The audio bucket is private and limited (AD-31). Read as the database owner: app roles cannot read bucket rows.
select is((select public from storage.buckets where id = 'lesson-audio'), false, 'the audio bucket is private');
select is((select file_size_limit from storage.buckets where id = 'lesson-audio'), 2097152::bigint, 'the audio bucket limit is 2 MB');

select pg_temp.as_ha();
insert into ids select 'l1', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 1');
insert into ids select 'l2', public.create_lesson('c1000000-0000-0000-0000-000000000001', 'Bai 2');

-- E02-REQ-40: the server refuses an invalid row and saves nothing.
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"abc","pinyin":"abc","meaning":"x"}]', 'append')$$, (select v from ids where k = 'l1')),
  '23514', 'VOCABULARY_INVALID', 'E02-REQ-40: no Chinese character is refused');
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":" "}]', 'append')$$, (select v from ids where k = 'l1')),
  '23514', 'VOCABULARY_INVALID', 'E02-REQ-40: a missing meaning is refused');
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"xin chào"},{"hanzi":"","pinyin":"a","meaning":"b"}]', 'append')$$, (select v from ids where k = 'l1')),
  '23514', 'VOCABULARY_INVALID', 'one bad row refuses the whole list');
select is((select count(*)::int from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1')), 0, 'a refused list saves nothing');
select throws_ok(format($$select * from public.save_vocabulary(%L, '[]', 'append')$$, (select v from ids where k = 'l1')), '23514', 'VOCABULARY_INVALID', 'an empty list is refused');
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"x"}]', 'merge')$$, (select v from ids where k = 'l1')), '22023', 'BAD_REQUEST', 'an unknown mode is refused');

-- E02-REQ-43: add three words, then three more at the end.
select is((select count(*)::int from public.save_vocabulary((select v from ids where k = 'l1'),
  '[{"hanzi":"  请假 ","pinyin":"qǐngjià","meaning":"xin nghỉ phép"},{"hanzi":"生病","pinyin":"shēngbìng","meaning":"bị ốm"},{"hanzi":"明天","pinyin":"míngtiān","meaning":"ngày mai"}]', 'append')), 3,
  'E02-REQ-43: three new words wait for audio');
select is((select string_agg(hanzi, ',' order by position) from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1')), '请假,生病,明天', 'words are trimmed and in order');
select is((select count(*)::int from public.save_vocabulary((select v from ids where k = 'l1'),
  '[{"hanzi":"主管","pinyin":"zhǔguǎn","meaning":"tổ trưởng"},{"hanzi":"上班","pinyin":"shàngbān","meaning":"đi làm"}]', 'append')), 5, 'E02-REQ-43: five words now wait for audio');
select is((select string_agg(hanzi, ',' order by position) from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1')), '请假,生病,明天,主管,上班', 'new words go to the end');
select is((select meanings ->> 'vi' from public.vocabulary_items where hanzi = '生病'), 'bị ốm', 'the meaning is stored under "vi"');

-- Words appear in the lesson content without a correct answer or any hidden field.
select is(jsonb_array_length(public.get_lesson_content((select v from ids where k = 'l1')) -> 'vocabulary'), 5, 'get_lesson_content returns the words');
select is((public.get_lesson_content((select v from ids where k = 'l1')) -> 'vocabulary' -> 0 ->> 'audio_status'), 'pending', 'a new word is pending');

-- Audio is generated by the service role: reserve, store, keep.
reset role;
select is(public.tts_reserve_characters(10, 20), true, 'E02-REQ-65: 10 characters fit into a limit of 20');
select is(public.tts_reserve_characters(10, 20), true, 'the 20th character still fits');
select is(public.tts_reserve_characters(1, 20), false, 'E02-REQ-65: the 21st is refused');
select is((select characters from public.tts_usage), 20, 'a refused request counts nothing');
select is(public.tts_reserve_characters(30, 20), false, 'E02-REQ-65: a request larger than the limit is refused');
select lives_ok($$select public.tts_release_characters(5)$$, 'characters of a failed request are given back');
select is((select characters from public.tts_usage), 15, 'the count went down');

insert into ids select 'w1', id from public.vocabulary_items where hanzi = '请假';
insert into ids select 'w2', id from public.vocabulary_items where hanzi = '生病';
select is(public.vocabulary_store_generated_audio((select v from ids where k = 'w1'), '请假', 'aaaaaaaa-0000-0000-0000-00000000000a/x/y/f1.mp3'), true, 'E02-REQ-46: generated audio is stored');
select is((select audio_status || '|' || audio_source from public.vocabulary_items where id = (select v from ids where k = 'w1')), 'ready|generated', 'the word is ready');
select is(public.vocabulary_store_generated_audio((select v from ids where k = 'w2'), '别的', 'p/q.mp3'), false, 'audio for changed characters is not stored');
select lives_ok(format($$select public.vocabulary_mark_failed(%L, '生病')$$, (select v from ids where k = 'w2')), 'E02-REQ-48: a word can be marked failed');
select is((select audio_status::text from public.vocabulary_items where id = (select v from ids where k = 'w2')), 'failed', 'the word shows failed');
select lives_ok(format($$select public.vocabulary_mark_failed(%L, '请假')$$, (select v from ids where k = 'w1')), 'marking a ready word failed does nothing');
select is((select audio_status::text from public.vocabulary_items where id = (select v from ids where k = 'w1')), 'ready', 'a ready word stays ready');

-- E02-REQ-47 and E02-REQ-45: a change of meaning keeps the file; new characters reset it and queue the old file.
select pg_temp.as_ha();
select lives_ok(format($$select public.update_vocabulary_item(%L, '请假', 'qǐngjià', 'nghỉ phép')$$, (select v from ids where k = 'w1')), 'E02-REQ-45: edit the meaning of one word');
select is((select audio_status || '|' || audio_path from public.vocabulary_items where id = (select v from ids where k = 'w1')), 'ready|aaaaaaaa-0000-0000-0000-00000000000a/x/y/f1.mp3', 'E02-REQ-47: the same characters keep the audio file');
select is((select count(*)::int from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1') and audio_status = 'pending'), 3, 'E02-REQ-45: the other words are unchanged');
select lives_ok(format($$select public.update_vocabulary_item(%L, '请假条', 'qǐngjiàtiáo', 'đơn xin nghỉ')$$, (select v from ids where k = 'w1')), 'edit the characters of one word');
select is((select audio_status::text from public.vocabulary_items where id = (select v from ids where k = 'w1')), 'pending', 'E02-REQ-46: new characters wait for new audio');
reset role;
select is((select count(*)::int from public.files_to_delete where bucket = 'lesson-audio'), 1, 'the old audio file is queued for deletion');

-- E02-REQ-38 replace all: words whose characters are in the new list keep their audio; the others go.
reset role;
select is(public.vocabulary_store_generated_audio((select id from public.vocabulary_items where hanzi = '明天'), '明天', 'aaaaaaaa-0000-0000-0000-00000000000a/x/y/f2.mp3'), true, 'audio of another word is stored');
select pg_temp.as_ha();
select is((select count(*)::int from public.save_vocabulary((select v from ids where k = 'l1'),
  '[{"hanzi":"明天","pinyin":"míngtiān","meaning":"mai"},{"hanzi":"新","pinyin":"xīn","meaning":"mới"}]', 'replace_all')), 1,
  'E02-REQ-43: replace all adds the new word and only that one waits for audio');
select is((select audio_path from public.vocabulary_items where hanzi = '明天'), 'aaaaaaaa-0000-0000-0000-00000000000a/x/y/f2.mp3', 'E02-REQ-47: replace all keeps the audio of a word that is in the new list');
select is((select string_agg(hanzi, ',' order by position) from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1')), '明天,新', 'the lesson holds exactly the new list');

-- Own recording (E02-REQ-51): file must exist and belong to the word.
select is((select count(*)::int from public.vocabulary_items where lesson_id = (select v from ids where k = 'l1')), 2, 'two words remain');
insert into ids select 'w3', id from public.vocabulary_items where hanzi = '新';
select throws_ok(format($$select public.set_vocabulary_recording(%L, 'other/path.mp3')$$, (select v from ids where k = 'w3')), '22023', 'BAD_REQUEST', 'a recording path of another word is refused');
select throws_ok(format($$select public.set_vocabulary_recording(%L, %L)$$, (select v from ids where k = 'w3'),
  'aaaaaaaa-0000-0000-0000-00000000000a/' || (select v from ids where k = 'l1') || '/' || (select v from ids where k = 'w3') || '/r1.mp3'),
  '23514', 'AUDIO_FILE_MISSING', 'a recording that is not stored is refused');
select lives_ok(format($$insert into storage.objects (bucket_id, name) values ('lesson-audio', %L)$$,
  'aaaaaaaa-0000-0000-0000-00000000000a/' || (select v from ids where k = 'l1') || '/' || (select v from ids where k = 'w3') || '/r1.mp3'), 'a teacher stores a recording');
select lives_ok(format($$select public.set_vocabulary_recording(%L, %L)$$, (select v from ids where k = 'w3'),
  'aaaaaaaa-0000-0000-0000-00000000000a/' || (select v from ids where k = 'l1') || '/' || (select v from ids where k = 'w3') || '/r1.mp3'), 'E02-REQ-51: the recording becomes the audio');
select is((select audio_status || '|' || audio_source from public.vocabulary_items where id = (select v from ids where k = 'w3')), 'ready|recorded', 'the word is ready with a recording');
select lives_ok(format($$select public.update_vocabulary_item(%L, '新', 'xīn', 'mới mẻ')$$, (select v from ids where k = 'w3')), 'edit the meaning of the recorded word');
select is((select audio_source::text from public.vocabulary_items where id = (select v from ids where k = 'w3')), 'recorded', 'E02-REQ-51: the recording still plays after a meaning edit');

reset role;
select is(public.vocabulary_store_generated_audio((select v from ids where k = 'w3'), '新', 'p/z.mp3'), false, 'a generated file never replaces a recording');

-- Other teachers' centers and learners.
select pg_temp.as_bich();
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"x"}]', 'append')$$, (select v from ids where k = 'l1')), 'P0002', 'NOT_FOUND', 'another center cannot save words');
select is((select count(*)::int from public.vocabulary_items), 0, 'another center cannot read words');
select pg_temp.as_lan();
select is((select count(*)::int from public.vocabulary_items), 0, 'AD-27: a learner cannot read words of a draft lesson');
select throws_ok(format($$select * from public.save_vocabulary(%L, '[{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"x"}]', 'append')$$, (select v from ids where k = 'l1')), '42501', 'FORBIDDEN', 'a learner cannot save words');

select * from finish();
rollback;
