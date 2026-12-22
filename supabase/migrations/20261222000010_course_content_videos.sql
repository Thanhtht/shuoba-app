-- Migration 10 (E02 story 2): lesson videos: records, resumable uploads, private bucket, life-cycle functions.
-- Design: epic-course-content/arch-epic-course-content (AD-27, AD-28, AD-31, AD-34). Forward-only.
-- Replaces `lesson_other_content_count()`, `list_course_lessons()`, `get_lesson_content()`, `set_lesson_status()` and
-- `delete_draft_lesson()` of migration 9 with versions that know about videos.

-- ---------------------------------------------------------------------------------------------------------------
create type public.video_kind as enum ('lecture', 'situation');

create table public.videos (
  id               uuid primary key default gen_random_uuid(),
  center_id        uuid not null references public.centers (id) on delete restrict,
  lesson_id        uuid not null references public.lessons (id) on delete restrict,
  kind             public.video_kind not null,
  title            text not null check (btrim(title) <> ''),
  position         int not null,
  file_path        text not null unique,
  size_bytes       bigint not null check (size_bytes > 0),
  duration_seconds int check (duration_seconds is null or duration_seconds >= 0),
  created_at       timestamptz not null default now()
);
create index videos_lesson_position_idx on public.videos (lesson_id, position);

-- An upload that has started and not finished. A row younger than 24 hours counts as "upload in progress"
-- (E02-REQ-37, E02-REQ-64). `video_id` is set for a replacement; the old file stays until the new one is stored.
create table public.video_uploads (
  id         uuid primary key default gen_random_uuid(),
  center_id  uuid not null references public.centers (id) on delete restrict,
  lesson_id  uuid not null references public.lessons (id) on delete cascade,
  video_id   uuid references public.videos (id) on delete cascade,
  kind       public.video_kind not null,
  title      text not null check (btrim(title) <> ''),
  size_bytes bigint not null check (size_bytes > 0),
  file_path  text not null unique,
  created_by uuid references public.accounts (id) on delete restrict,
  created_at timestamptz not null default now()
);
create index video_uploads_lesson_idx on public.video_uploads (lesson_id);

-- A video belongs to a lesson of the same center (AD-17).
create function public.check_video_lesson_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l_center uuid;
begin
  select center_id into l_center from public.lessons where id = new.lesson_id;
  if l_center is distinct from new.center_id then
    raise exception 'video and lesson must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger videos_lesson_center_match
  before insert or update of lesson_id, center_id on public.videos
  for each row execute function public.check_video_lesson_center();
create trigger video_uploads_lesson_center_match
  before insert or update of lesson_id, center_id on public.video_uploads
  for each row execute function public.check_video_lesson_center();

alter table public.videos enable row level security;
alter table public.video_uploads enable row level security;
revoke all on public.videos, public.video_uploads from anon, authenticated;
grant all on public.videos, public.video_uploads to service_role;
-- Rows are created, ordered, replaced and deleted only by the SQL functions below (AD-28). Title and type are plain fields.
grant select on public.videos, public.video_uploads to authenticated;
grant update (title, kind) on public.videos to authenticated;

create policy videos_select on public.videos for select to authenticated
  using (public.can_read_lesson(lesson_id));
create policy videos_update_admin on public.videos for update to authenticated
  using (public.can_read_lesson(lesson_id) and public.current_account_role() in ('admin', 'super_admin'))
  with check (center_id = public.current_center_id());
create policy video_uploads_select_admin on public.video_uploads for select to authenticated
  using (center_id = public.current_center_id() and public.is_session_active()
         and public.current_account_role() in ('admin', 'super_admin'));
create policy video_uploads_service on public.video_uploads for select to service_role using (true);
create policy videos_service on public.videos for select to service_role using (true);

-- ---------------------------------------------------------------------------------------------------------------
-- Private bucket: MP4 only, 50 MB on the free plan (BR-08, AD-34). The Pro plan raises this one number to 200 MB
-- (docs/operations.md); the website and `start_video_upload()` both read it from here.
-- Path: {center_id}/{course_id}/{lesson_id}/{upload_id}.mp4  (every upload gets a new name, AD-31)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-videos', 'lesson-videos', false, 52428800, array['video/mp4'])
on conflict (id) do update
  set public = false, file_size_limit = 52428800, allowed_mime_types = array['video/mp4'];

-- Read: whoever may read the lesson (AD-27). Upload: an admin of the same center who has an open upload row for
-- exactly this file name (so nobody can store a video that the database does not know about).
create policy lesson_videos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.can_read_lesson(((storage.foldername(name))[3])::uuid)
  );
create policy lesson_videos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-videos'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.current_account_role() in ('admin', 'super_admin')
    and exists (
      select 1 from public.video_uploads u
      where u.file_path = name and u.center_id = public.current_center_id()
    )
  );

-- The upload limit in bytes, so the website can refuse a large file before it sends anything (E02-REQ-29).
create function public.get_video_size_limit() returns bigint
language sql stable security definer set search_path = '' as $$
  select b.file_size_limit from storage.buckets b where b.id = 'lesson-videos'
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Replaced versions of the story-1 helpers.

-- Content of a lesson other than its notes: videos now; vocabulary (story 3) and questions (story 4) add to this.
create or replace function public.lesson_other_content_count(p_lesson_id uuid) returns int
language sql stable security definer set search_path = '' as $$
  select (select count(*)::int from public.videos v where v.lesson_id = p_lesson_id)
$$;

-- True when a video upload of this lesson started less than 24 hours ago (E02-REQ-37).
create function public.lesson_has_upload_in_progress(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.video_uploads u
    where u.lesson_id = p_lesson_id and u.created_at > now() - interval '24 hours'
  )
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
           (select count(*)::int from public.videos v where v.lesson_id = l.id), 0, 0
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
    'vocabulary', '[]'::jsonb,
    'questions', '[]'::jsonb
  );
end $$;

-- E02-REQ-37: a lesson with a video upload in progress cannot be published or shown.
create or replace function public.set_lesson_status(p_lesson_id uuid, p_status public.lesson_status) returns void
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  act text;
begin
  perform public.require_admin();
  select * into l from public.lessons where id = p_lesson_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if l.status = p_status then
    return;
  end if;
  if p_status = 'draft' then
    raise exception 'LESSON_WAS_PUBLISHED' using errcode = '23514'; -- E02-REQ-12
  end if;
  if p_status = 'published' and public.lesson_has_upload_in_progress(l.id) then
    raise exception 'UPLOAD_IN_PROGRESS' using errcode = '23514'; -- E02-REQ-37
  end if;
  if p_status = 'published' and l.status = 'draft' and public.lesson_is_empty(l.id) then
    raise exception 'LESSON_EMPTY' using errcode = '23514'; -- E02-REQ-10
  end if;
  act := case
    when p_status = 'hidden' then 'lesson_hidden'
    when l.status = 'draft' then 'lesson_published'
    else 'lesson_shown'
  end;
  update public.lessons
  set status = p_status,
      first_published_at = case when p_status = 'published' then coalesce(first_published_at, now()) else first_published_at end
  where id = l.id;
  insert into public.audit_log (center_id, actor_id, action, details)
  values (l.center_id, auth.uid(), act, jsonb_build_object('course_id', l.course_id, 'lesson_id', l.id));
end $$;

-- E02-REQ-13, 14: also removes the videos of the lesson and queues their files (AD-31).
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
  where o.bucket_id = 'lesson-images' and o.name like l.center_id::text || '/' || l.id::text || '/%'
  on conflict do nothing;
  insert into public.files_to_delete (bucket, path)
  select 'lesson-videos', v.file_path from public.videos v where v.lesson_id = l.id
  union
  select 'lesson-videos', u.file_path from public.video_uploads u where u.lesson_id = l.id
  on conflict do nothing;
  delete from public.video_uploads where lesson_id = l.id;
  delete from public.videos where lesson_id = l.id;
  delete from public.lesson_notes where lesson_id = l.id;
  delete from public.lessons where id = l.id;
  insert into public.audit_log (center_id, actor_id, action, details)
  values (l.center_id, auth.uid(), 'lesson_deleted', jsonb_build_object('course_id', l.course_id, 'lesson_id', l.id));
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Video life cycle (E02-REQ-25..35, 64).

-- Order of the items of a lesson in one step. `p_kind` is 'videos' now; words and questions arrive with stories 3 and 4.
create function public.reorder_lesson_items(p_lesson_id uuid, p_kind text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_kind <> 'videos' then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  if not exists (select 1 from public.lessons where id = p_lesson_id and center_id = public.current_center_id()) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform 1 from public.videos where lesson_id = p_lesson_id for update;
  if (select array_agg(id order by id) from public.videos where lesson_id = p_lesson_id)
     is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
    raise exception 'ORDER_CHANGED' using errcode = '23514';
  end if;
  update public.videos v set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where v.id = o.id;
end $$;

-- Starts an upload; the browser then sends the file straight to storage under the returned path.
-- `p_video_id` is set to replace the file of an existing video (title and position stay).
create function public.start_video_upload(
  p_lesson_id uuid, p_title text, p_kind public.video_kind, p_size_bytes bigint, p_video_id uuid default null
) returns table (upload_id uuid, file_path text)
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  v public.videos;
  size_limit bigint;
  new_id uuid := gen_random_uuid();
  new_path text;
  new_title text := btrim(coalesce(p_title, ''));
  new_kind public.video_kind := p_kind;
begin
  perform public.require_admin();
  select * into l from public.lessons where id = p_lesson_id and center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_size_bytes is null or p_size_bytes <= 0 then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  size_limit := public.get_video_size_limit();
  if size_limit is not null and p_size_bytes > size_limit then
    raise exception 'VIDEO_TOO_LARGE' using errcode = '23514'; -- E02-REQ-29, BR-08
  end if;
  if p_video_id is not null then
    select * into v from public.videos where id = p_video_id and lesson_id = l.id;
    if not found then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
    new_title := v.title;
    new_kind := v.kind;
    -- One replacement at a time: an older unfinished one is dropped and its file queued.
    insert into public.files_to_delete (bucket, path)
    select 'lesson-videos', u.file_path from public.video_uploads u where u.video_id = v.id
    on conflict do nothing;
    delete from public.video_uploads where video_id = v.id;
  elsif new_title = '' or p_kind is null then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  new_path := l.center_id::text || '/' || l.course_id::text || '/' || l.id::text || '/' || new_id::text || '.mp4';
  insert into public.video_uploads (id, center_id, lesson_id, video_id, kind, title, size_bytes, file_path, created_by)
  values (new_id, l.center_id, l.id, p_video_id, new_kind, new_title, p_size_bytes, new_path, auth.uid());
  return query select new_id, new_path;
end $$;

-- Ends an upload once the file is stored: adds the video, or swaps the file of the video being replaced and queues
-- the old one for deletion (E02-REQ-33). Returns the video id. `p_duration_seconds` comes from the file itself.
create function public.finish_video_upload(p_upload_id uuid, p_duration_seconds int default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  u public.video_uploads;
  old_path text;
  result_id uuid;
begin
  perform public.require_admin();
  select * into u from public.video_uploads where id = p_upload_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'lesson-videos' and o.name = u.file_path) then
    raise exception 'VIDEO_FILE_MISSING' using errcode = '23514';
  end if;
  if u.video_id is null then
    insert into public.videos (center_id, lesson_id, kind, title, position, file_path, size_bytes, duration_seconds)
    values (u.center_id, u.lesson_id, u.kind, u.title,
            (select coalesce(max(x.position), 0) + 1 from public.videos x where x.lesson_id = u.lesson_id),
            u.file_path, u.size_bytes, p_duration_seconds)
    returning id into result_id;
  else
    select file_path into old_path from public.videos where id = u.video_id for update;
    update public.videos
    set file_path = u.file_path, size_bytes = u.size_bytes, duration_seconds = p_duration_seconds
    where id = u.video_id;
    insert into public.files_to_delete (bucket, path) values ('lesson-videos', old_path) on conflict do nothing;
    result_id := u.video_id;
  end if;
  delete from public.video_uploads where id = u.id;
  return result_id;
end $$;

-- Cancels an upload; a replaced video keeps its old file (E02-REQ-34). The partly stored file is queued for deletion.
create function public.cancel_video_upload(p_upload_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u public.video_uploads;
begin
  perform public.require_admin();
  select * into u from public.video_uploads where id = p_upload_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  insert into public.files_to_delete (bucket, path) values ('lesson-videos', u.file_path) on conflict do nothing;
  delete from public.video_uploads where id = u.id;
end $$;

-- E02-REQ-35: deletes the record and queues the file for good. A published lesson keeps one kind of content (E02-REQ-17).
create function public.delete_video(p_video_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v public.videos;
  l public.lessons;
begin
  perform public.require_admin();
  select * into v from public.videos where id = p_video_id and center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select * into l from public.lessons where id = v.lesson_id for update;
  if l.status <> 'draft'
     and public.lesson_other_content_count(l.id) <= 1
     and not exists (select 1 from public.lesson_notes n where n.lesson_id = l.id and public.notes_have_content(n.content)) then
    raise exception 'LAST_CONTENT' using errcode = '23514';
  end if;
  insert into public.files_to_delete (bucket, path)
  select 'lesson-videos', v.file_path
  union
  select 'lesson-videos', u.file_path from public.video_uploads u where u.video_id = v.id
  on conflict do nothing;
  delete from public.video_uploads where video_id = v.id;
  delete from public.videos where id = v.id;
end $$;

-- The unfinished uploads of a lesson for the lesson page (E02-REQ-64). `file_stored` is true when the last part
-- arrived but the tab closed before `finish_video_upload` ran: the page then finishes it by itself.
create function public.list_video_uploads(p_lesson_id uuid)
returns table (
  id uuid, video_id uuid, kind public.video_kind, title text, size_bytes bigint, file_path text,
  created_at timestamptz, file_stored boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_admin();
  return query
    select u.id, u.video_id, u.kind, u.title, u.size_bytes, u.file_path, u.created_at,
           exists (select 1 from storage.objects o where o.bucket_id = 'lesson-videos' and o.name = u.file_path)
    from public.video_uploads u
    where u.lesson_id = p_lesson_id and u.center_id = public.current_center_id()
      and u.created_at > now() - interval '24 hours'
    order by u.created_at;
end $$;

-- Called by content-cleanup with the service role: an upload older than 24 hours can no longer be resumed
-- (Supabase drops it), so its row goes and its file joins the deletion queue.
create function public.queue_stale_video_uploads(p_center_id uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare removed int;
begin
  with stale as (
    delete from public.video_uploads u
    where u.center_id = p_center_id and u.created_at <= now() - interval '24 hours'
    returning u.file_path
  ), ins as (
    insert into public.files_to_delete (bucket, path)
    select 'lesson-videos', file_path from stale
    on conflict do nothing
    returning 1
  )
  select count(*) into removed from ins;
  return removed;
end $$;

-- Hosted Supabase grants new functions to the app roles by default, so everything is revoked first and only the
-- functions that the admin website calls are granted again.
revoke all on function
  public.check_video_lesson_center(), public.get_video_size_limit(), public.lesson_has_upload_in_progress(uuid),
  public.lesson_other_content_count(uuid), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.set_lesson_status(uuid, public.lesson_status), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.start_video_upload(uuid, text, public.video_kind, bigint, uuid),
  public.finish_video_upload(uuid, int), public.cancel_video_upload(uuid), public.delete_video(uuid),
  public.list_video_uploads(uuid), public.queue_stale_video_uploads(uuid)
  from public, anon, authenticated;
grant execute on function
  public.get_video_size_limit(), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.set_lesson_status(uuid, public.lesson_status), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.start_video_upload(uuid, text, public.video_kind, bigint, uuid),
  public.finish_video_upload(uuid, int), public.cancel_video_upload(uuid), public.delete_video(uuid),
  public.list_video_uploads(uuid)
  to authenticated;
grant execute on function
  public.check_video_lesson_center(), public.get_video_size_limit(), public.lesson_has_upload_in_progress(uuid),
  public.lesson_other_content_count(uuid), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.set_lesson_status(uuid, public.lesson_status), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.start_video_upload(uuid, text, public.video_kind, bigint, uuid),
  public.finish_video_upload(uuid, int), public.cancel_video_upload(uuid), public.delete_video(uuid),
  public.list_video_uploads(uuid), public.queue_stale_video_uploads(uuid)
  to service_role;
