-- Migration 11 (E02 story 3): lesson vocabulary with generated or recorded audio, and the monthly audio character count.
-- Design: epic-course-content/arch-epic-course-content (AD-27, AD-28, AD-31, AD-33). Forward-only.
-- Replaces `lesson_other_content_count()`, `list_course_lessons()`, `get_lesson_content()`, `reorder_lesson_items()` and
-- `delete_draft_lesson()` of migration 10 with versions that know about vocabulary.

-- ---------------------------------------------------------------------------------------------------------------
create type public.vocab_audio_status as enum ('pending', 'ready', 'failed');
create type public.vocab_audio_source as enum ('generated', 'recorded');

-- Words belong to one lesson; there is no shared dictionary (Thành, 2026-12-22).
create table public.vocabulary_items (
  id           uuid primary key default gen_random_uuid(),
  center_id    uuid not null references public.centers (id) on delete restrict,
  lesson_id    uuid not null references public.lessons (id) on delete restrict,
  position     int not null,
  hanzi        text not null check (btrim(hanzi) <> ''),
  pinyin       text not null check (btrim(pinyin) <> ''),
  meanings     jsonb not null default '{}'::jsonb,
  audio_status public.vocab_audio_status not null default 'pending',
  audio_source public.vocab_audio_source,
  audio_path   text unique,
  created_at   timestamptz not null default now(),
  -- A word is "ready" exactly when it has a file and knows where the file came from.
  constraint vocabulary_audio_consistent check (
    (audio_status = 'ready' and audio_path is not null and audio_source is not null)
    or (audio_status <> 'ready' and audio_path is null and audio_source is null)
  )
);
create index vocabulary_items_lesson_position_idx on public.vocabulary_items (lesson_id, position);

create function public.check_vocabulary_lesson_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l_center uuid;
begin
  select center_id into l_center from public.lessons where id = new.lesson_id;
  if l_center is distinct from new.center_id then
    raise exception 'word and lesson must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger vocabulary_items_lesson_center_match
  before insert or update of lesson_id, center_id on public.vocabulary_items
  for each row execute function public.check_vocabulary_lesson_center();

alter table public.vocabulary_items enable row level security;
revoke all on public.vocabulary_items from anon, authenticated;
grant all on public.vocabulary_items to service_role;
-- Words are created, changed, ordered and deleted only by the SQL functions below (AD-28): a change of the characters
-- must also reset the audio, so no plain-field write is granted.
grant select on public.vocabulary_items to authenticated;
create policy vocabulary_items_select on public.vocabulary_items for select to authenticated
  using (public.can_read_lesson(lesson_id));
create policy vocabulary_items_service on public.vocabulary_items for select to service_role using (true);

-- Characters sent to Google per calendar month for the whole project (AD-33). Service role only.
create table public.tts_usage (
  month      date primary key,
  characters int not null default 0 check (characters >= 0)
);
alter table public.tts_usage enable row level security;
revoke all on public.tts_usage from anon, authenticated;
grant all on public.tts_usage to service_role;
create policy tts_usage_service on public.tts_usage for select to service_role using (true);

-- ---------------------------------------------------------------------------------------------------------------
-- Private bucket for word audio: MP3 and M4A, 2 MB. Path: {center_id}/{lesson_id}/{vocabulary_item_id}/{file_id}.{mp3|m4a}
-- (every file gets a new name, AD-31).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-audio', 'lesson-audio', false, 2097152, array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152,
      allowed_mime_types = array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a'];

create policy lesson_audio_select on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-audio'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.can_read_lesson(((storage.foldername(name))[2])::uuid)
  );
-- A teacher of the same center stores a recording; generated files are stored by the Edge Function (service role).
create policy lesson_audio_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-audio'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.current_account_role() in ('admin', 'super_admin')
    and public.can_read_lesson(((storage.foldername(name))[2])::uuid)
  );

-- ---------------------------------------------------------------------------------------------------------------
-- Replaced versions of the story-2 helpers.

create or replace function public.lesson_other_content_count(p_lesson_id uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.videos v where v.lesson_id = p_lesson_id)
       + (select count(*)::int from public.vocabulary_items w where w.lesson_id = p_lesson_id)
$$;

drop function public.list_course_lessons(uuid);
create function public.list_course_lessons(p_course_id uuid)
returns table (
  id                uuid,
  name              text,
  short_description text,
  "position"        int,
  status            public.lesson_status,
  first_published_at timestamptz,
  video_count       int,
  word_count        int,
  question_count    int
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select l.id, l.name, l.short_description, l.position, l.status, l.first_published_at,
           (select count(*)::int from public.videos v where v.lesson_id = l.id),
           (select count(*)::int from public.vocabulary_items w where w.lesson_id = l.id), 0
    from public.lessons l
    where l.course_id = p_course_id and l.center_id = public.current_center_id()
    order by l.position, l.created_at;
end $$;

create or replace function public.get_lesson_content(p_lesson_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  l public.lessons;
  n public.lesson_notes;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if not public.can_read_lesson(p_lesson_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into l from public.lessons where id = p_lesson_id;
  select * into n from public.lesson_notes where lesson_id = p_lesson_id;
  return jsonb_build_object(
    'lesson', jsonb_build_object(
      'id', l.id, 'course_id', l.course_id, 'name', l.name,
      'short_description', l.short_description, 'status', l.status, 'position', l.position),
    'notes', case when n.lesson_id is null then null
                  else jsonb_build_object('content', n.content, 'version', n.version) end,
    'videos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', v.id, 'kind', v.kind, 'title', v.title, 'position', v.position,
               'file_path', v.file_path, 'size_bytes', v.size_bytes, 'duration_seconds', v.duration_seconds)
             order by v.position, v.created_at)
      from public.videos v where v.lesson_id = l.id), '[]'::jsonb),
    'vocabulary', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', w.id, 'position', w.position, 'hanzi', w.hanzi, 'pinyin', w.pinyin,
               'meaning', coalesce(w.meanings ->> 'vi', ''), 'audio_status', w.audio_status,
               'audio_source', w.audio_source, 'audio_path', w.audio_path)
             order by w.position, w.created_at)
      from public.vocabulary_items w where w.lesson_id = l.id), '[]'::jsonb),
    'questions', '[]'::jsonb
  );
end $$;

create or replace function public.delete_draft_lesson(p_lesson_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
begin
  perform public.require_admin();
  select * into l from public.lessons where id = p_lesson_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if l.first_published_at is not null or l.status <> 'draft' then
    raise exception 'LESSON_WAS_PUBLISHED' using errcode = '23514'; -- BR-13
  end if;
  insert into public.files_to_delete (bucket, path)
  select o.bucket_id, o.name from storage.objects o
  where o.bucket_id in ('lesson-images', 'lesson-audio') and o.name like l.center_id::text || '/' || l.id::text || '/%'
  on conflict do nothing;
  insert into public.files_to_delete (bucket, path)
  select 'lesson-videos', v.file_path from public.videos v where v.lesson_id = l.id
  union
  select 'lesson-videos', u.file_path from public.video_uploads u where u.lesson_id = l.id
  on conflict do nothing;
  delete from public.video_uploads where lesson_id = l.id;
  delete from public.videos where lesson_id = l.id;
  delete from public.vocabulary_items where lesson_id = l.id;
  delete from public.lesson_notes where lesson_id = l.id;
  delete from public.lessons where id = l.id;
  insert into public.audit_log (center_id, actor_id, action, details)
  values (l.center_id, auth.uid(), 'lesson_deleted', jsonb_build_object('course_id', l.course_id, 'lesson_id', l.id));
end $$;

-- Order of the items of a lesson in one step: `p_kind` is 'videos' or 'vocabulary' (questions arrive with story 4).
create or replace function public.reorder_lesson_items(p_lesson_id uuid, p_kind text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_kind not in ('videos', 'vocabulary') then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  if not exists (select 1 from public.lessons where id = p_lesson_id and center_id = public.current_center_id()) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_kind = 'videos' then
    perform 1 from public.videos where lesson_id = p_lesson_id for update;
    if (select array_agg(id order by id) from public.videos where lesson_id = p_lesson_id)
       is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
      raise exception 'ORDER_CHANGED' using errcode = '23514';
    end if;
    update public.videos v set position = o.n
    from unnest(p_ids) with ordinality as o(id, n)
    where v.id = o.id;
  else
    perform 1 from public.vocabulary_items where lesson_id = p_lesson_id for update;
    if (select array_agg(id order by id) from public.vocabulary_items where lesson_id = p_lesson_id)
       is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
      raise exception 'ORDER_CHANGED' using errcode = '23514';
    end if;
    update public.vocabulary_items w set position = o.n
    from unnest(p_ids) with ordinality as o(id, n)
    where w.id = o.id;
  end if;
end $$;

-- The delete_video guard must now also count words as content (E02-REQ-17); same body as migration 10, no change needed:
-- it calls lesson_other_content_count(), which is replaced above.

-- ---------------------------------------------------------------------------------------------------------------
-- Vocabulary life cycle (E02-REQ-38..52).

-- True when the text holds at least one Chinese character (E02-REQ-40).
create function public.has_han_character(p_text text) returns boolean
language sql immutable set search_path = '' as $$
  select p_text ~ '[\u3400-\u4dbf\u4e00-\u9fff]'
$$;

-- Saves a pasted list: `p_items` is a JSON array of { hanzi, pinyin, meaning }. 'append' adds the words after the existing
-- ones; 'replace_all' makes the lesson hold exactly this list. A word whose characters are already in the lesson keeps its
-- audio file, generated or recorded (E02-REQ-47); only new words wait for audio. Returns the words that wait for audio.
create function public.save_vocabulary(p_lesson_id uuid, p_items jsonb, p_mode text) returns table (id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  e jsonb;
  n int := 0;
  base int;
  new_hanzi text;
  new_pinyin text;
  new_meaning text;
  matched uuid[] := '{}';
  found_id uuid;
begin
  perform public.require_admin();
  select * into l from public.lessons where public.lessons.id = p_lesson_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_mode is null or p_mode not in ('append', 'replace_all') then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 500 then
    raise exception 'VOCABULARY_INVALID' using errcode = '23514';
  end if;
  -- Check every row before changing anything (E02-REQ-40; the website checks too, the server decides).
  for e in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(e) <> 'object'
       or btrim(coalesce(e ->> 'hanzi', '')) = '' or btrim(coalesce(e ->> 'pinyin', '')) = ''
       or btrim(coalesce(e ->> 'meaning', '')) = '' or not public.has_han_character(e ->> 'hanzi') then
      raise exception 'VOCABULARY_INVALID' using errcode = '23514';
    end if;
  end loop;

  select coalesce(max(w.position), 0) into base from public.vocabulary_items w where w.lesson_id = l.id;
  for e in select * from jsonb_array_elements(p_items) loop
    n := n + 1;
    new_hanzi := btrim(e ->> 'hanzi');
    new_pinyin := btrim(e ->> 'pinyin');
    new_meaning := btrim(e ->> 'meaning');
    found_id := null;
    if p_mode = 'replace_all' then
      select w.id into found_id from public.vocabulary_items w
      where w.lesson_id = l.id and w.hanzi = new_hanzi and w.id <> all (matched)
      order by w.position, w.created_at limit 1;
    end if;
    if found_id is not null then
      update public.vocabulary_items w
      set pinyin = new_pinyin, meanings = jsonb_build_object('vi', new_meaning), position = n
      where w.id = found_id;
      matched := matched || found_id;
    else
      insert into public.vocabulary_items (center_id, lesson_id, position, hanzi, pinyin, meanings)
      values (l.center_id, l.id, case when p_mode = 'append' then base + n else n end, new_hanzi, new_pinyin,
              jsonb_build_object('vi', new_meaning))
      returning public.vocabulary_items.id into found_id;
      matched := matched || found_id;
    end if;
  end loop;

  if p_mode = 'replace_all' then
    insert into public.files_to_delete (bucket, path)
    select 'lesson-audio', w.audio_path from public.vocabulary_items w
    where w.lesson_id = l.id and w.id <> all (matched) and w.audio_path is not null
    on conflict do nothing;
    delete from public.vocabulary_items w where w.lesson_id = l.id and w.id <> all (matched);
  end if;

  return query
    select w.id from public.vocabulary_items w
    where w.lesson_id = l.id and w.audio_status = 'pending'
    order by w.position, w.created_at;
end $$;

-- Edits one word and leaves the others unchanged (E02-REQ-45). New characters drop the old audio, also a recording
-- (arch-epic, "Word audio"), and wait for new audio; the same characters keep their file (E02-REQ-47, 51).
create function public.update_vocabulary_item(p_id uuid, p_hanzi text, p_pinyin text, p_meaning text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.vocabulary_items;
  new_hanzi text := btrim(coalesce(p_hanzi, ''));
  new_pinyin text := btrim(coalesce(p_pinyin, ''));
  new_meaning text := btrim(coalesce(p_meaning, ''));
begin
  perform public.require_admin();
  select * into w from public.vocabulary_items where id = p_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if new_hanzi = '' or new_pinyin = '' or new_meaning = '' or not public.has_han_character(new_hanzi) then
    raise exception 'VOCABULARY_INVALID' using errcode = '23514';
  end if;
  if new_hanzi <> w.hanzi then
    if w.audio_path is not null then
      insert into public.files_to_delete (bucket, path) values ('lesson-audio', w.audio_path) on conflict do nothing;
    end if;
    update public.vocabulary_items
    set hanzi = new_hanzi, pinyin = new_pinyin, meanings = jsonb_build_object('vi', new_meaning),
        audio_status = 'pending', audio_source = null, audio_path = null
    where id = w.id;
  else
    update public.vocabulary_items
    set pinyin = new_pinyin, meanings = jsonb_build_object('vi', new_meaning)
    where id = w.id;
  end if;
end $$;

-- Deletes one word and queues its audio file. A published lesson keeps one kind of content (E02-REQ-17).
create function public.delete_vocabulary_item(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.vocabulary_items;
  l public.lessons;
begin
  perform public.require_admin();
  select * into w from public.vocabulary_items where id = p_id and center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into l from public.lessons where id = w.lesson_id for update;
  if l.status <> 'draft'
     and public.lesson_other_content_count(l.id) <= 1
     and not exists (select 1 from public.lesson_notes n where n.lesson_id = l.id and public.notes_have_content(n.content)) then
    raise exception 'LAST_CONTENT' using errcode = '23514';
  end if;
  if w.audio_path is not null then
    insert into public.files_to_delete (bucket, path) values ('lesson-audio', w.audio_path) on conflict do nothing;
  end if;
  delete from public.vocabulary_items where id = w.id;
end $$;

-- E02-REQ-51: the teacher stored a recording under `p_path`; from now on it is the word's audio.
create function public.set_vocabulary_recording(p_id uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  w public.vocabulary_items;
begin
  perform public.require_admin();
  select * into w from public.vocabulary_items where id = p_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_path is null or p_path not like w.center_id::text || '/' || w.lesson_id::text || '/' || w.id::text || '/%' then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'lesson-audio' and o.name = p_path) then
    raise exception 'AUDIO_FILE_MISSING' using errcode = '23514';
  end if;
  if w.audio_path is not null and w.audio_path <> p_path then
    insert into public.files_to_delete (bucket, path) values ('lesson-audio', w.audio_path) on conflict do nothing;
  end if;
  update public.vocabulary_items
  set audio_status = 'ready', audio_source = 'recorded', audio_path = p_path
  where id = w.id;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Used by the Edge Functions with the service role only.

-- AD-33: counts characters for this calendar month before anything is sent to Google. Returns false when the request
-- would pass the limit; then nothing is counted and nothing may be sent.
create function public.tts_reserve_characters(p_chars int, p_limit int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  this_month date := date_trunc('month', now() at time zone 'utc')::date;
  total int;
begin
  if p_chars < 0 or p_limit < 0 or p_chars > p_limit then
    return false;
  end if;
  insert into public.tts_usage (month, characters) values (this_month, 0) on conflict (month) do nothing;
  update public.tts_usage set characters = characters + p_chars
  where month = this_month and characters + p_chars <= p_limit
  returning characters into total;
  return total is not null;
end $$;

-- Gives back characters of words that Google did not read (a failed request is not charged).
create function public.tts_release_characters(p_chars int) returns void
language sql security definer set search_path = '' as $$
  update public.tts_usage set characters = greatest(0, characters - greatest(0, p_chars))
  where month = date_trunc('month', now() at time zone 'utc')::date
$$;

-- Stores the generated file on a word, only when its characters are unchanged and no recording exists (arch-epic,
-- "Word audio"). Returns false then; the caller removes the file it just stored.
create function public.vocabulary_store_generated_audio(p_id uuid, p_expected_hanzi text, p_path text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  w public.vocabulary_items;
begin
  select * into w from public.vocabulary_items where id = p_id for update;
  if not found or w.hanzi <> p_expected_hanzi or w.audio_source = 'recorded' then
    return false;
  end if;
  if w.audio_path is not null then
    insert into public.files_to_delete (bucket, path) values ('lesson-audio', w.audio_path) on conflict do nothing;
  end if;
  update public.vocabulary_items
  set audio_status = 'ready', audio_source = 'generated', audio_path = p_path
  where id = w.id;
  return true;
end $$;

-- Marks a word whose audio could not be made (E02-REQ-48). Never touches a word that already has audio.
create function public.vocabulary_mark_failed(p_id uuid, p_expected_hanzi text) returns void
language sql security definer set search_path = '' as $$
  update public.vocabulary_items set audio_status = 'failed'
  where id = p_id and hanzi = p_expected_hanzi and audio_status in ('pending', 'failed')
$$;

-- Hosted Supabase grants new functions to the app roles by default, so everything is revoked first and only the
-- functions that the admin website calls are granted again.
revoke all on function
  public.check_vocabulary_lesson_center(), public.has_han_character(text),
  public.lesson_other_content_count(uuid), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.delete_draft_lesson(uuid), public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_vocabulary(uuid, jsonb, text), public.update_vocabulary_item(uuid, text, text, text),
  public.delete_vocabulary_item(uuid), public.set_vocabulary_recording(uuid, text),
  public.tts_reserve_characters(int, int), public.tts_release_characters(int),
  public.vocabulary_store_generated_audio(uuid, text, text), public.vocabulary_mark_failed(uuid, text)
  from public, anon, authenticated;
grant execute on function
  public.list_course_lessons(uuid), public.get_lesson_content(uuid), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_vocabulary(uuid, jsonb, text), public.update_vocabulary_item(uuid, text, text, text),
  public.delete_vocabulary_item(uuid), public.set_vocabulary_recording(uuid, text)
  to authenticated;
grant execute on function
  public.check_vocabulary_lesson_center(), public.has_han_character(text),
  public.lesson_other_content_count(uuid), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.delete_draft_lesson(uuid), public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_vocabulary(uuid, jsonb, text), public.update_vocabulary_item(uuid, text, text, text),
  public.delete_vocabulary_item(uuid), public.set_vocabulary_recording(uuid, text),
  public.tts_reserve_characters(int, int), public.tts_release_characters(int),
  public.vocabulary_store_generated_audio(uuid, text, text), public.vocabulary_mark_failed(uuid, text)
  to service_role;
