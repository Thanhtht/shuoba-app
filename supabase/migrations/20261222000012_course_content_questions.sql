-- Migration 12 (E02 story 4): multiple-choice questions of a lesson, with the answer key kept apart (BR-09).
-- Design: epic-course-content/arch-epic-course-content (AD-27, AD-28, AD-29, AD-30). Forward-only.
-- Replaces `list_course_lessons()`, `get_lesson_content()`, `reorder_lesson_items()` and `delete_draft_lesson()` of
-- migration 11 with versions that know about questions. Questions do not count as lesson content for publishing
-- (E02-REQ-10 names video, vocabulary and notes), so `lesson_other_content_count()` stays as it is.

-- ---------------------------------------------------------------------------------------------------------------
-- Question text and answers: learners may read them (they need them to take the quiz) while the lesson is readable.
-- `answers` is a JSON array of 2 to 4 objects { id, text }; it never holds the correct answer.
create table public.questions (
  id         uuid primary key default gen_random_uuid(),
  center_id  uuid not null references public.centers (id) on delete restrict,
  lesson_id  uuid not null references public.lessons (id) on delete restrict,
  position   int not null,
  text       text not null check (btrim(text) <> ''),
  answers    jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) between 2 and 4),
  created_at timestamptz not null default now()
);
create index questions_lesson_position_idx on public.questions (lesson_id, position);

-- The correct answer lives in its own table that learners cannot read (AD-9, AD-29).
create table public.question_answer_keys (
  question_id       uuid primary key references public.questions (id) on delete cascade,
  center_id         uuid not null references public.centers (id) on delete restrict,
  correct_answer_id text not null
);

-- A question belongs to a lesson of the same center (AD-17); a key belongs to a question of the same center.
create function public.check_question_lesson_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l_center uuid;
begin
  select center_id into l_center from public.lessons where id = new.lesson_id;
  if l_center is distinct from new.center_id then
    raise exception 'question and lesson must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger questions_lesson_center_match
  before insert or update of lesson_id, center_id on public.questions
  for each row execute function public.check_question_lesson_center();

create function public.check_answer_key_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare q_center uuid;
begin
  select center_id into q_center from public.questions where id = new.question_id;
  if q_center is distinct from new.center_id then
    raise exception 'answer key and question must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger question_answer_keys_center_match
  before insert or update of question_id, center_id on public.question_answer_keys
  for each row execute function public.check_answer_key_center();

alter table public.questions enable row level security;
alter table public.question_answer_keys enable row level security;
revoke all on public.questions, public.question_answer_keys from anon, authenticated;
grant all on public.questions, public.question_answer_keys to service_role;
-- Questions are written only by the SQL functions below (AD-28): question and key must change together.
grant select on public.questions to authenticated;
grant select on public.question_answer_keys to authenticated;

create policy questions_select on public.questions for select to authenticated
  using (public.can_read_lesson(lesson_id));
create policy questions_service on public.questions for select to service_role using (true);
-- Only a teacher of the same center reads a correct answer (BR-09); the question editor is the only reader (AD-29).
create policy question_answer_keys_select_admin on public.question_answer_keys for select to authenticated
  using (center_id = public.current_center_id() and public.is_session_active()
         and public.current_account_role() in ('admin', 'super_admin'));
create policy question_answer_keys_service on public.question_answer_keys for select to service_role using (true);

-- ---------------------------------------------------------------------------------------------------------------
-- Replaced versions of the story-3 helpers.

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
           (select count(*)::int from public.vocabulary_items w where w.lesson_id = l.id),
           (select count(*)::int from public.questions q where q.lesson_id = l.id)
    from public.lessons l
    where l.course_id = p_course_id and l.center_id = public.current_center_id()
    order by l.position, l.created_at;
end $$;

-- AD-29: the object never holds a correct answer, for any role.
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
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', q.id, 'position', q.position, 'text', q.text, 'answers', q.answers)
             order by q.position, q.created_at)
      from public.questions q where q.lesson_id = l.id), '[]'::jsonb)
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
  delete from public.questions where lesson_id = l.id; -- the answer keys go with them
  delete from public.lesson_notes where lesson_id = l.id;
  delete from public.lessons where id = l.id;
  insert into public.audit_log (center_id, actor_id, action, details)
  values (l.center_id, auth.uid(), 'lesson_deleted', jsonb_build_object('course_id', l.course_id, 'lesson_id', l.id));
end $$;

-- Order of the items of a lesson in one step: `p_kind` is 'videos', 'vocabulary' or 'questions'.
create or replace function public.reorder_lesson_items(p_lesson_id uuid, p_kind text, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.require_admin();
  if p_kind not in ('videos', 'vocabulary', 'questions') then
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
  elsif p_kind = 'vocabulary' then
    perform 1 from public.vocabulary_items where lesson_id = p_lesson_id for update;
    if (select array_agg(id order by id) from public.vocabulary_items where lesson_id = p_lesson_id)
       is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
      raise exception 'ORDER_CHANGED' using errcode = '23514';
    end if;
    update public.vocabulary_items w set position = o.n
    from unnest(p_ids) with ordinality as o(id, n)
    where w.id = o.id;
  else
    perform 1 from public.questions where lesson_id = p_lesson_id for update;
    if (select array_agg(id order by id) from public.questions where lesson_id = p_lesson_id)
       is distinct from (select array_agg(x order by x) from unnest(p_ids) x) then
      raise exception 'ORDER_CHANGED' using errcode = '23514';
    end if;
    update public.questions q set position = o.n
    from unnest(p_ids) with ordinality as o(id, n)
    where q.id = o.id;
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Question life cycle (E02-REQ-53..56, 59).

-- Saves a question and its answer key in one step. `p_question_id` is null for a new question (added at the end of the
-- lesson); otherwise the question is changed in place and keeps its position. `p_answers` is a JSON array of 2 to 4 answer
-- texts and `p_correct_index` (counted from 0) says which one is correct. The server decides what is valid (E02-REQ-54):
-- empty question, fewer than 2 or more than 4 answers, an empty answer, two equal answers (ignoring case and extra
-- spaces) or no correct answer are refused with QUESTION_INVALID and nothing is saved. Answer ids are made here; a quiz
-- attempt keeps its own copy of the texts (AD-30), so changing the ids of a question harms no result.
create function public.save_question(
  p_lesson_id uuid, p_question_id uuid, p_text text, p_answers jsonb, p_correct_index int
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  q public.questions;
  q_text text := btrim(coalesce(p_text, ''));
  texts text[] := '{}';
  a jsonb;
  t text;
  built jsonb := '[]'::jsonb;
  ids text[] := '{}';
  new_id text;
  i int;
  base int;
  result_id uuid;
begin
  perform public.require_admin();
  select * into l from public.lessons where id = p_lesson_id and center_id = public.current_center_id() for update;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if p_question_id is not null then
    select * into q from public.questions where id = p_question_id and lesson_id = l.id for update;
    if not found then
      raise exception 'NOT_FOUND' using errcode = 'P0002';
    end if;
  end if;

  if q_text = '' or p_answers is null or jsonb_typeof(p_answers) <> 'array'
     or jsonb_array_length(p_answers) not between 2 and 4 then
    raise exception 'QUESTION_INVALID' using errcode = '23514';
  end if;
  for a in select * from jsonb_array_elements(p_answers) loop
    if jsonb_typeof(a) <> 'string' then
      raise exception 'QUESTION_INVALID' using errcode = '23514';
    end if;
    t := btrim(a #>> '{}');
    if t = '' or lower(regexp_replace(t, '\s+', ' ', 'g')) = any (texts) then
      raise exception 'QUESTION_INVALID' using errcode = '23514'; -- empty or equal answers
    end if;
    texts := texts || lower(regexp_replace(t, '\s+', ' ', 'g'));
    new_id := gen_random_uuid()::text;
    ids := ids || new_id;
    built := built || jsonb_build_object('id', new_id, 'text', t);
  end loop;
  if p_correct_index is null or p_correct_index < 0 or p_correct_index >= cardinality(ids) then
    raise exception 'QUESTION_INVALID' using errcode = '23514'; -- no correct answer
  end if;

  if p_question_id is null then
    select coalesce(max(x.position), 0) + 1 into base from public.questions x where x.lesson_id = l.id;
    insert into public.questions (center_id, lesson_id, position, text, answers)
    values (l.center_id, l.id, base, q_text, built)
    returning public.questions.id into result_id;
  else
    update public.questions set text = q_text, answers = built where public.questions.id = q.id;
    result_id := q.id;
  end if;
  insert into public.question_answer_keys (question_id, center_id, correct_answer_id)
  values (result_id, l.center_id, ids[p_correct_index + 1])
  on conflict (question_id) do update set correct_answer_id = excluded.correct_answer_id;
  return result_id;
end $$;

-- Deletes one question and its key for good. Not a learning record (AD-30): past quiz attempts keep their own copy.
-- A published lesson may lose its last question: it then becomes a lesson without a quiz (E02-REQ-59); the website asks
-- the teacher to confirm first.
create function public.delete_question(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  q public.questions;
begin
  perform public.require_admin();
  select * into q from public.questions where id = p_id and center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform 1 from public.lessons where id = q.lesson_id for update;
  delete from public.questions where id = q.id; -- the key goes with it
end $$;

-- Hosted Supabase grants new functions to the app roles by default, so everything is revoked first and only the
-- functions that the admin website calls are granted again.
revoke all on function
  public.check_question_lesson_center(), public.check_answer_key_center(),
  public.list_course_lessons(uuid), public.get_lesson_content(uuid), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_question(uuid, uuid, text, jsonb, int), public.delete_question(uuid)
  from public, anon, authenticated;
grant execute on function
  public.list_course_lessons(uuid), public.get_lesson_content(uuid), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_question(uuid, uuid, text, jsonb, int), public.delete_question(uuid)
  to authenticated;
grant execute on function
  public.check_question_lesson_center(), public.check_answer_key_center(),
  public.list_course_lessons(uuid), public.get_lesson_content(uuid), public.delete_draft_lesson(uuid),
  public.reorder_lesson_items(uuid, text, uuid[]),
  public.save_question(uuid, uuid, text, jsonb, int), public.delete_question(uuid)
  to service_role;
