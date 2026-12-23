-- Migration 13 (epic 3, story 1): lesson completions, the unlock order and the learner's course path.
-- AD-35: one function computes the unlock order. AD-36: one insert path for completions. AD-37: lock states are
-- computed at each read, never stored. BR-11 (permanent completion), BR-12 (progress), BR-14 / BR-14a (lessons in order).

-- ---------------------------------------------------------------------------------------------------------------
-- A completion belongs to the account and the lesson, not to an enrollment: a learner who joins the same course again
-- keeps it. Foreign keys restrict deletion, so a completion is never lost with its lesson or account (BR-11, BR-13).
create table public.lesson_completions (
  id           uuid primary key default gen_random_uuid(),
  center_id    uuid not null references public.centers (id) on delete restrict,
  account_id   uuid not null references public.accounts (id) on delete restrict,
  lesson_id    uuid not null references public.lessons (id) on delete restrict,
  completed_at timestamptz not null default now(),
  unique (account_id, lesson_id)
);
create index lesson_completions_lesson_idx on public.lesson_completions (lesson_id);

alter table public.lesson_completions enable row level security;
revoke all on public.lesson_completions from anon, authenticated;
grant all on public.lesson_completions to service_role;
-- Reads only: no app role inserts, updates or deletes. Only record_lesson_completion() inserts (AD-36).
grant select on public.lesson_completions to authenticated;

create policy lesson_completions_select_own on public.lesson_completions for select to authenticated
  using (account_id = auth.uid() and public.is_session_active());
create policy lesson_completions_select_admin on public.lesson_completions for select to authenticated
  using (
    center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
    and public.is_session_active()
  );

-- ---------------------------------------------------------------------------------------------------------------
-- AD-35: the only code that computes lesson number, completion, open, locked and next.
-- Published lessons only (BR-12): draft and hidden lessons neither count nor block (E03-REQ-17).
-- Rule (BR-14): the furthest completed lesson, every lesson before it and the one right after it are open; a learner
-- without a completion has the first lesson open. A teacher's change is read from the current order (BR-14a).
-- `is_next` marks the lesson after the furthest completed one; when none follows, the first uncompleted lesson; when
-- every lesson is done, no row.
create function public.course_lesson_states(p_account_id uuid, p_course_id uuid)
returns table (
  lesson_id         uuid,
  lesson_number     int,
  name              text,
  short_description text,
  state             text,
  is_next           boolean,
  completed_at      timestamptz
)
language sql stable security definer set search_path = '' as $$
  with ordered as (
    select l.id, l.name, l.short_description, c.completed_at,
           row_number() over (order by l.position, l.created_at, l.id)::int as n
    from public.lessons l
    left join public.lesson_completions c on c.lesson_id = l.id and c.account_id = p_account_id
    where l.course_id = p_course_id and l.status = 'published'
  ),
  furthest as (
    select coalesce(max(n) filter (where completed_at is not null), 0) as f from ordered
  ),
  nxt as (
    select coalesce(
      (select min(o.n) from ordered o, furthest f where o.n > f.f),
      (select min(o.n) from ordered o where o.completed_at is null)
    ) as n
  )
  select o.id, o.n, o.name, o.short_description,
         case when o.completed_at is not null then 'done'
              when o.n <= f.f + 1 then 'open'
              else 'locked' end,
         coalesce(o.n = x.n, false),
         o.completed_at
  from ordered o cross join furthest f cross join nxt x
  order by o.n
$$;

-- AD-36: the only code that inserts a completion. Does nothing when one exists; returns the first date either way.
create function public.record_lesson_completion(p_account_id uuid, p_lesson_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  done_at timestamptz;
begin
  insert into public.lesson_completions (center_id, account_id, lesson_id)
  select l.center_id, p_account_id, l.id from public.lessons l where l.id = p_lesson_id
  on conflict (account_id, lesson_id) do nothing;
  select c.completed_at into done_at from public.lesson_completions c
  where c.account_id = p_account_id and c.lesson_id = p_lesson_id;
  return done_at;
end $$;

revoke all on function public.course_lesson_states(uuid, uuid), public.record_lesson_completion(uuid, uuid)
  from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------------------------
-- AD-27: the learner branch now also asks for an open lesson (E03-REQ-14). Every content and file policy calls this.
create or replace function public.can_read_lesson(p_lesson_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_session_active() and exists (
    select 1 from public.lessons l
    where l.id = p_lesson_id
      and l.center_id = public.current_center_id()
      and (
        public.current_account_role() in ('admin', 'super_admin')
        or (
          public.current_account_role() = 'learner'
          and l.status = 'published'
          and public.can_access_course(l.course_id)
          and exists (
            select 1 from public.course_lesson_states(auth.uid(), l.course_id) s
            where s.lesson_id = l.id and s.state <> 'locked'
          )
        )
      )
  )
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- get_lesson_content(): a locked lesson of the learner's own course gets its own error code (E03-REQ-14).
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
    if public.current_account_role() = 'learner' and exists (
      select 1 from public.lessons x
      where x.id = p_lesson_id and x.center_id = public.current_center_id()
        and x.status = 'published' and public.can_access_course(x.course_id)
    ) then
      raise exception 'LESSON_LOCKED' using errcode = '55000';
    end if;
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
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', q.id, 'position', q.position, 'text', q.text, 'answers', q.answers)
             order by q.position, q.created_at)
      from public.questions q where q.lesson_id = l.id), '[]'::jsonb)
  );
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- The learner's course path (S04). `first_hanzi` is the first word of the next lesson, for the "Học tiếp" card.
create function public.get_course_lessons(p_course_id uuid)
returns table (
  lesson_id         uuid,
  lesson_number     int,
  name              text,
  short_description text,
  state             text,
  is_next           boolean,
  first_hanzi       text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() <> 'learner' or not public.can_access_course(p_course_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  return query
    select s.lesson_id, s.lesson_number, s.name, s.short_description, s.state, s.is_next,
           case when s.is_next then (
             select w.hanzi from public.vocabulary_items w
             where w.lesson_id = s.lesson_id order by w.position, w.created_at limit 1
           ) end
    from public.course_lesson_states(auth.uid(), p_course_id) s
    order by s.lesson_number;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- E03-REQ-19: "Đã học xong" for a lesson without questions. Locks the lesson row first, as save_question() does, so a
-- question saved at the same moment cannot slip past the check. A second call returns the first date.
create function public.mark_lesson_done(p_lesson_id uuid) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  lesson_state text;
  done_at timestamptz;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() <> 'learner' then
    raise exception 'FORBIDDEN' using errcode = '42501'; -- INV-3: only learners complete lessons
  end if;
  select * into l from public.lessons
  where id = p_lesson_id and center_id = public.current_center_id() and status = 'published'
  for update;
  if not found or not public.can_access_course(l.course_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select s.state, s.completed_at into lesson_state, done_at
  from public.course_lesson_states(auth.uid(), l.course_id) s where s.lesson_id = l.id;
  if lesson_state = 'done' then
    return done_at;
  end if;
  if lesson_state = 'locked' then
    raise exception 'LESSON_LOCKED' using errcode = '55000';
  end if;
  if exists (select 1 from public.questions q where q.lesson_id = l.id) then
    raise exception 'LESSON_HAS_QUESTIONS' using errcode = '55000';
  end if;
  return public.record_lesson_completion(auth.uid(), l.id);
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- get_my_courses() with progress and the enrollment date (E03-REQ-04, E03-REQ-05). Expired courses keep their progress.
drop function public.get_my_courses();
create function public.get_my_courses()
returns table (
  enrollment_id   uuid,
  course_id       uuid,
  course_name     text,
  cohort_id       uuid,
  cohort_name     text,
  access_end_date date,
  is_expired      boolean,
  days_left       int,
  lessons_done    int,
  lessons_total   int,
  enrolled_at     timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  return query
    select e.id, c.id, c.name, k.id, k.name, e.access_end_date,
           e.access_end_date < today,
           greatest(e.access_end_date - today, 0),
           (select count(*)::int from public.course_lesson_states(auth.uid(), c.id) s where s.state = 'done'),
           (select count(*)::int from public.course_lesson_states(auth.uid(), c.id) s),
           e.created_at
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    left join public.cohorts k on k.id = e.cohort_id
    where e.account_id = auth.uid()
      and e.center_id = public.current_center_id()
      and e.status = 'active'
    order by e.access_end_date desc, c.name;
end $$;

revoke all on function public.get_my_courses(), public.get_course_lessons(uuid), public.mark_lesson_done(uuid)
  from public, anon;
grant execute on function public.get_my_courses(), public.get_course_lessons(uuid), public.mark_lesson_done(uuid)
  to authenticated, service_role;
