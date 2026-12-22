-- Migration 9 (E02 story 1): course content foundation: lessons, notes, one read rule, status and order functions.
-- Design: epic-course-content/arch-epic-course-content (AD-26..AD-32). Forward-only.
-- Later stories replace `lesson_other_content_count()`, `list_course_lessons()` and `get_lesson_content()` with versions
-- that include their own tables (videos, vocabulary, questions).

-- ---------------------------------------------------------------------------------------------------------------
-- Courses: description and display order (E02-REQ-01, E02-REQ-02). Existing rows are numbered by creation time.
alter table public.courses add column short_description text;
alter table public.courses add column position int not null default 0;

update public.courses c
set position = numbered.n
from (
  select id, row_number() over (partition by center_id order by created_at, id) as n
  from public.courses
) numbered
where numbered.id = c.id;

-- A course created without a position goes to the end of its center's list.
create function public.courses_set_position() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.position is null or new.position = 0 then
    select coalesce(max(c.position), 0) + 1 into new.position from public.courses c where c.center_id = new.center_id;
  end if;
  return new;
end $$;
create trigger courses_position before insert on public.courses
  for each row execute function public.courses_set_position();

grant insert (short_description) , update (short_description) on public.courses to authenticated;

-- E02-REQ-03: a hidden course is not offered for new Lớp. Enrolled learners keep access (E02-REQ-04):
-- `can_access_course()` does not look at the course status.
create function public.check_cohort_course_visible() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c_status public.visibility_status;
begin
  select status into c_status from public.courses where id = new.course_id;
  if c_status = 'hidden' then
    raise exception 'COURSE_HIDDEN' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger cohorts_course_visible
  before insert or update of course_id on public.cohorts
  for each row execute function public.check_cohort_course_visible();

-- ---------------------------------------------------------------------------------------------------------------
-- Audit: new actions (E02-REQ-61). `details` keeps ids only (AD-23).
alter table public.audit_log drop constraint audit_log_action_check;
alter table public.audit_log add constraint audit_log_action_check check (action in (
  'account_created', 'password_reset', 'device_limit_changed', 'access_end_date_changed',
  'enrollment_added', 'enrollment_removed', 'account_locked', 'account_unlocked',
  'account_anonymized', 'cohort_hidden', 'course_hidden',
  'course_shown', 'lesson_published', 'lesson_hidden', 'lesson_shown', 'lesson_deleted'
));

create or replace function public.audit_courses_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.status is distinct from old.status then
    insert into public.audit_log (center_id, actor_id, action, details)
    values (new.center_id, auth.uid(),
            case when new.status = 'hidden' then 'course_hidden' else 'course_shown' end,
            jsonb_build_object('course_id', new.id));
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Lessons and notes.
create type public.lesson_status as enum ('draft', 'published', 'hidden');

create table public.lessons (
  id                 uuid primary key default gen_random_uuid(),
  center_id          uuid not null references public.centers (id) on delete restrict,
  course_id          uuid not null references public.courses (id) on delete restrict,
  name               text not null check (btrim(name) <> ''),
  short_description  text,
  position           int not null,
  status             public.lesson_status not null default 'draft',
  first_published_at timestamptz,
  created_at         timestamptz not null default now()
);
create index lessons_course_position_idx on public.lessons (course_id, position);
create index lessons_center_idx on public.lessons (center_id);

-- A lesson belongs to a course of the same center (AD-17).
create function public.check_lesson_course_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c_center uuid;
begin
  select center_id into c_center from public.courses where id = new.course_id;
  if c_center is distinct from new.center_id then
    raise exception 'lesson and course must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger lessons_course_center_match
  before insert or update of course_id, center_id on public.lessons
  for each row execute function public.check_lesson_course_center();

-- E02-REQ-12: a published or hidden lesson never returns to draft.
create function public.check_lesson_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'draft' and old.status <> 'draft' then
    raise exception 'LESSON_WAS_PUBLISHED' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger lessons_status_change before update of status on public.lessons
  for each row execute function public.check_lesson_status_change();

-- `content` is the editor document (AD-32); `version` counts saves for the two-teachers warning (E02-REQ-63).
create table public.lesson_notes (
  lesson_id  uuid primary key references public.lessons (id) on delete cascade,
  center_id  uuid not null references public.centers (id) on delete restrict,
  content    jsonb not null,
  version    int not null default 1,
  updated_by uuid references public.accounts (id) on delete restrict,
  updated_at timestamptz not null default now()
);

-- Files that only the Storage API can remove (AD-31). The content-cleanup Edge Function empties this list.
create table public.files_to_delete (
  id        uuid primary key default gen_random_uuid(),
  bucket    text not null,
  path      text not null,
  queued_at timestamptz not null default now(),
  attempts  int not null default 0,
  unique (bucket, path)
);

alter table public.lessons enable row level security;
alter table public.lesson_notes enable row level security;
alter table public.files_to_delete enable row level security;

revoke all on public.lessons, public.lesson_notes, public.files_to_delete from anon, authenticated;
grant all on public.lessons, public.lesson_notes, public.files_to_delete to service_role;
-- Rows are created, ordered, published and deleted only by the SQL functions below (AD-28). Plain fields are direct.
grant select on public.lessons, public.lesson_notes to authenticated;
grant update (name, short_description) on public.lessons to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- AD-27: the one rule that decides who reads a lesson. Admin roles read every lesson of their center; a learner reads
-- a published lesson of a course with active access. The learning epic adds the unlock order inside this function.
create function public.can_read_lesson(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_session_active() and exists (
    select 1 from public.lessons l
    where l.id = p_lesson_id
      and l.center_id = public.current_center_id()
      and (
        public.current_account_role() in ('admin', 'super_admin')
        or (public.current_account_role() = 'learner' and l.status = 'published' and public.can_access_course(l.course_id))
      )
  )
$$;

create policy lessons_select on public.lessons for select to authenticated
  using (public.can_read_lesson(id));
create policy lessons_update_admin on public.lessons for update to authenticated
  using (public.can_read_lesson(id) and public.current_account_role() in ('admin', 'super_admin'))
  with check (center_id = public.current_center_id());
create policy lesson_notes_select on public.lesson_notes for select to authenticated
  using (public.can_read_lesson(lesson_id));
-- files_to_delete: service role only (no policy for app roles).
create policy files_to_delete_service_only on public.files_to_delete for select to service_role using (true);

-- Shared guard of the SQL functions that teachers call.
create function public.require_admin() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() not in ('admin', 'super_admin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
end $$;

-- True when the notes document holds text or an image (an empty editor document, or an empty list, does not count).
create function public.notes_have_content(p_content jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select p_content is not null
     and jsonb_path_exists(p_content, '$.** ? (@.type == "image" || (@.type == "text" && @.text != ""))')
$$;

-- Content of a lesson other than its notes: videos (story 2), vocabulary (story 3), questions (story 4) add to this.
create function public.lesson_other_content_count(p_lesson_id uuid) returns int
language sql stable security definer set search_path = '' as $$
  select 0
$$;

-- True when the lesson has no video, vocabulary or notes (E02-REQ-10).
create function public.lesson_is_empty(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.lesson_other_content_count(p_lesson_id) = 0
     and not exists (
       select 1 from public.lesson_notes n
       where n.lesson_id = p_lesson_id and public.notes_have_content(n.content)
     )
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- The lessons of one course with counts (E02-REQ-07). Counts of videos, words and questions arrive with stories 2-4.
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
    select l.id, l.name, l.short_description, l.position, l.status, l.first_published_at, 0, 0, 0
    from public.lessons l
    where l.course_id = p_course_id and l.center_id = public.current_center_id()
    order by l.position, l.created_at;
end $$;

-- One content shape for teachers and learners (AD-26, AD-29): never holds a correct answer.
create function public.get_lesson_content(p_lesson_id uuid) returns jsonb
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
    'videos', '[]'::jsonb,
    'vocabulary', '[]'::jsonb,
    'questions', '[]'::jsonb
  );
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- E02-REQ-06: adds a draft at the end of the course.
create function public.create_lesson(p_course_id uuid, p_name text, p_short_description text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.courses;
  new_id uuid;
begin
  perform public.require_admin();
  select * into c from public.courses where id = p_course_id and center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if btrim(coalesce(p_name, '')) = '' then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  insert into public.lessons (center_id, course_id, name, short_description, position)
  values (c.center_id, c.id, btrim(p_name), nullif(btrim(coalesce(p_short_description, '')), ''),
          (select coalesce(max(x.position), 0) + 1 from public.lessons x where x.course_id = c.id))
  returning id into new_id;
  return new_id;
end $$;

-- E02-REQ-09..12, 61: publish, hide and show. draft -> published, published -> hidden, hidden -> published.
create function public.set_lesson_status(p_lesson_id uuid, p_status public.lesson_status) returns void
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

-- E02-REQ-13, 14: deletes a never-published lesson with its content and queues its files (AD-31).
create function public.delete_draft_lesson(p_lesson_id uuid) returns void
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
  delete from public.lesson_notes where lesson_id = l.id;
  delete from public.lessons where id = l.id;
  insert into public.audit_log (center_id, actor_id, action, details)
  values (l.center_id, auth.uid(), 'lesson_deleted', jsonb_build_object('course_id', l.course_id, 'lesson_id', l.id));
end $$;

-- Order functions: save a full order in one step. The id set must match what is stored (ORDER_CHANGED).
create function public.reorder_courses(p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  perform 1 from public.courses where center_id = public.current_center_id() for update;
  if (select array_agg(id order by id) from public.courses where center_id = public.current_center_id())
     is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
    raise exception 'ORDER_CHANGED' using errcode = '23514';
  end if;
  update public.courses c set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where c.id = o.id;
end $$;

create function public.reorder_lessons(p_course_id uuid, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if not exists (select 1 from public.courses where id = p_course_id and center_id = public.current_center_id()) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform 1 from public.lessons where course_id = p_course_id for update;
  if (select array_agg(id order by id) from public.lessons where course_id = p_course_id)
     is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
    raise exception 'ORDER_CHANGED' using errcode = '23514';
  end if;
  update public.lessons l set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where l.id = o.id;
end $$;

-- E02-REQ-18, 63, 17: saves the notes page. `p_expected_version` is the version the teacher opened (0 = no notes yet).
-- Returns the new version.
create function public.save_lesson_notes(p_lesson_id uuid, p_content jsonb, p_expected_version int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  current_version int;
  new_version int;
begin
  perform public.require_admin();
  select * into l from public.lessons where id = p_lesson_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_content is null or jsonb_typeof(p_content) <> 'object' or p_content ->> 'type' is distinct from 'doc' then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  select version into current_version from public.lesson_notes where lesson_id = l.id;
  if coalesce(current_version, 0) <> coalesce(p_expected_version, 0) then
    raise exception 'NOTES_CHANGED' using errcode = '40001'; -- E02-REQ-63
  end if;
  -- E02-REQ-17: a live lesson keeps at least one kind of content.
  if l.status <> 'draft' and not public.notes_have_content(p_content) and public.lesson_other_content_count(l.id) = 0 then
    raise exception 'LAST_CONTENT' using errcode = '23514';
  end if;
  new_version := coalesce(current_version, 0) + 1;
  insert into public.lesson_notes (lesson_id, center_id, content, version, updated_by, updated_at)
  values (l.id, l.center_id, p_content, new_version, auth.uid(), now())
  on conflict (lesson_id) do update
    set content = excluded.content, version = excluded.version, updated_by = excluded.updated_by, updated_at = excluded.updated_at;
  return new_version;
end $$;

revoke all on function
  public.courses_set_position(), public.check_cohort_course_visible(), public.check_lesson_course_center(),
  public.check_lesson_status_change(), public.can_read_lesson(uuid), public.require_admin(), public.notes_have_content(jsonb),
  public.lesson_other_content_count(uuid), public.lesson_is_empty(uuid), public.list_course_lessons(uuid),
  public.get_lesson_content(uuid), public.create_lesson(uuid, text, text), public.set_lesson_status(uuid, public.lesson_status),
  public.delete_draft_lesson(uuid), public.reorder_courses(uuid[]), public.reorder_lessons(uuid, uuid[]),
  public.save_lesson_notes(uuid, jsonb, int)
  from public, anon;
grant execute on function
  public.can_read_lesson(uuid), public.list_course_lessons(uuid), public.get_lesson_content(uuid),
  public.create_lesson(uuid, text, text), public.set_lesson_status(uuid, public.lesson_status),
  public.delete_draft_lesson(uuid), public.reorder_courses(uuid[]), public.reorder_lessons(uuid, uuid[]),
  public.save_lesson_notes(uuid, jsonb, int)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------------------------
-- Note images: one private bucket, 2 MB, JPEG and PNG (AD-31). Path: {center_id}/{lesson_id}/{file_id}.{jpg|png}
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lesson-images', 'lesson-images', false, 2097152, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = false, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png'];

-- A file may be read when its lesson may be read (AD-27); only admin roles of the same center may upload.
create policy lesson_images_select on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-images'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.can_read_lesson(((storage.foldername(name))[2])::uuid)
  );
create policy lesson_images_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'lesson-images'
    and (storage.foldername(name))[1] = public.current_center_id()::text
    and public.current_account_role() in ('admin', 'super_admin')
    and public.can_read_lesson(((storage.foldername(name))[2])::uuid)
  );

-- Orphans: images uploaded for notes that never used them (the teacher left the page, or removed the picture).
-- Called by content-cleanup with the service role; the files go to the same queue as everything else.
create function public.queue_orphan_note_images(p_center_id uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare queued int;
begin
  with orphans as (
    select o.bucket_id, o.name from storage.objects o
    where o.bucket_id = 'lesson-images'
      and o.name like p_center_id::text || '/%'
      and o.created_at < now() - interval '24 hours'
      and not exists (
        select 1 from public.lesson_notes n
        where n.center_id = p_center_id and strpos(n.content::text, o.name) > 0
      )
  ), ins as (
    insert into public.files_to_delete (bucket, path)
    select bucket_id, name from orphans
    on conflict do nothing
    returning 1
  )
  select count(*) into queued from ins;
  return queued;
end $$;
revoke all on function public.queue_orphan_note_images(uuid) from public, anon, authenticated;
grant execute on function public.queue_orphan_note_images(uuid) to service_role;
