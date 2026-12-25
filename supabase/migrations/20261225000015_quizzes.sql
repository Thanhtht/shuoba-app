-- Migration 15 (epic 4, story 1): the lesson quiz. Question explanation, closed attempt records, server grading,
-- completion by a pass and the learner's best score. Forward-only.
-- Design: epic-quizzes-progress-monitoring/arch-epic (AD-43 .. AD-49). Builds on AD-9 (completion written by the
-- database), AD-29/AD-30 (no correct answer in lesson content; attempts keep their own copy), AD-35/AD-36 (one unlock
-- function, one completion insert path).

-- ---------------------------------------------------------------------------------------------------------------
-- AD-44: the explanation lives with the answer key. Learners can read the `questions` table directly, so no column of
-- `questions` may hold it. `question_answer_keys` is readable by admins only.
alter table public.question_answer_keys add column explanation text;

-- ---------------------------------------------------------------------------------------------------------------
-- AD-43: an attempt is a closed copy. No app role touches the table: reads and the only insert go through functions.
create table public.quiz_attempts (
  id               uuid primary key default gen_random_uuid(),
  center_id        uuid not null references public.centers (id) on delete restrict,
  account_id       uuid not null references public.accounts (id) on delete restrict,
  lesson_id        uuid not null references public.lessons (id) on delete restrict,
  submission_id    uuid not null,
  submitted_at     timestamptz not null default clock_timestamp(),
  correct_count    int not null check (correct_count >= 0),
  total_count      int not null check (total_count > 0 and correct_count <= total_count),
  score_percent    int not null check (score_percent between 0 and 100),
  passed           boolean not null,
  completed_lesson boolean not null,
  completed_course boolean not null,
  items            jsonb not null check (jsonb_typeof(items) = 'array'),
  unique (account_id, submission_id)
);
create index quiz_attempts_account_lesson_idx on public.quiz_attempts (account_id, lesson_id, submitted_at);

alter table public.quiz_attempts enable row level security;
revoke all on public.quiz_attempts from anon, authenticated;
grant all on public.quiz_attempts to service_role;
create policy quiz_attempts_service on public.quiz_attempts for select to service_role using (true);

-- An attempt never changes after the insert (AD-43). A corrected answer key does not regrade it.
create function public.quiz_attempts_closed() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'a quiz attempt is never changed or deleted' using errcode = '55000';
end $$;
create trigger quiz_attempts_no_change
  before update or delete on public.quiz_attempts
  for each row execute function public.quiz_attempts_closed();

-- ---------------------------------------------------------------------------------------------------------------
-- save_question() with an explanation (E04-REQ-01, 02). `p_explanation` null keeps the stored text, an empty text
-- removes it. AD-45: answer ids change only when the question text, an answer or the correct answer changes, so a
-- submission can tell whether the questions are still the ones the learner saw.
drop function public.save_question(uuid, uuid, text, jsonb, int);
create function public.save_question(
  p_lesson_id uuid, p_question_id uuid, p_text text, p_answers jsonb, p_correct_index int,
  p_explanation text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  q public.questions;
  q_text text := btrim(coalesce(p_text, ''));
  texts text[] := '{}';
  shown text[] := '{}';
  a jsonb;
  t text;
  built jsonb := '[]'::jsonb;
  ids text[] := '{}';
  new_id text;
  base int;
  result_id uuid;
  old_key public.question_answer_keys;
  old_texts text[];
  new_explanation text;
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
    select * into old_key from public.question_answer_keys where question_id = q.id;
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
    shown := shown || t;
  end loop;
  if p_correct_index is null or p_correct_index < 0 or p_correct_index >= cardinality(shown) then
    raise exception 'QUESTION_INVALID' using errcode = '23514'; -- no correct answer
  end if;

  -- Keep the answer ids when nothing a learner answers has changed.
  if q.id is not null and q.text = q_text then
    select array_agg(x ->> 'text' order by o) into old_texts
    from jsonb_array_elements(q.answers) with ordinality as e(x, o);
    if old_texts = shown
       and old_key.correct_answer_id = (q.answers -> p_correct_index ->> 'id') then
      built := q.answers;
    end if;
  end if;
  if built = '[]'::jsonb then
    for i in 1 .. cardinality(shown) loop
      new_id := gen_random_uuid()::text;
      ids := ids || new_id;
      built := built || jsonb_build_object('id', new_id, 'text', shown[i]);
    end loop;
  else
    select array_agg(x ->> 'id' order by o) into ids from jsonb_array_elements(built) with ordinality as e(x, o);
  end if;

  if p_explanation is null then
    new_explanation := old_key.explanation;
  else
    new_explanation := nullif(btrim(p_explanation), '');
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
  insert into public.question_answer_keys (question_id, center_id, correct_answer_id, explanation)
  values (result_id, l.center_id, ids[p_correct_index + 1], new_explanation)
  on conflict (question_id) do update
    set correct_answer_id = excluded.correct_answer_id, explanation = excluded.explanation;
  return result_id;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- AD-49: best score and number of attempts come only from here. The rows of course_lesson_states() plus the learner's
-- best score (whole percent, rounded down at grading) and number of attempts per lesson.
create function public.learner_lesson_progress(p_account_id uuid, p_course_id uuid)
returns table (
  lesson_id         uuid,
  lesson_number     int,
  name              text,
  short_description text,
  state             text,
  is_next           boolean,
  completed_at      timestamptz,
  best_score_percent int,
  attempt_count     int
)
language sql stable security definer set search_path = '' as $$
  select s.lesson_id, s.lesson_number, s.name, s.short_description, s.state, s.is_next, s.completed_at,
         (select max(a.score_percent) from public.quiz_attempts a
          where a.account_id = p_account_id and a.lesson_id = s.lesson_id),
         (select count(*)::int from public.quiz_attempts a
          where a.account_id = p_account_id and a.lesson_id = s.lesson_id)
  from public.course_lesson_states(p_account_id, p_course_id) s
  order by s.lesson_number
$$;

-- The result of one stored attempt, with the learner's best score and attempt count for the lesson.
create function public.quiz_attempt_result(p_attempt_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'attempt_id', a.id, 'submitted_at', a.submitted_at,
    'correct_count', a.correct_count, 'total_count', a.total_count,
    'score_percent', a.score_percent, 'passed', a.passed,
    'completed_lesson', a.completed_lesson, 'completed_course', a.completed_course,
    'best_score_percent', (select max(b.score_percent) from public.quiz_attempts b
                           where b.account_id = a.account_id and b.lesson_id = a.lesson_id),
    'attempt_count', (select count(*)::int from public.quiz_attempts b
                      where b.account_id = a.account_id and b.lesson_id = a.lesson_id),
    'items', a.items)
  from public.quiz_attempts a where a.id = p_attempt_id
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- E04-REQ-12 .. 21: the only code that writes a quiz attempt (AD-43). `p_items` holds one entry per question in the
-- order shown: { question_id, answer_ids (all answers in the order shown), chosen_answer_id }.
create function public.submit_quiz(p_lesson_id uuid, p_submission_id uuid, p_items jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  l public.lessons;
  lesson_state text;
  was_done boolean;
  existing public.quiz_attempts;
  item jsonb;
  qid uuid;
  chosen text;
  q record;
  seen_questions uuid[] := '{}';
  shown_ids text[];
  current_ids text[];
  stored jsonb := '[]'::jsonb;
  answer_ids jsonb;
  shown_answers jsonb;
  correct int := 0;
  total int := 0;
  pct int;
  did_pass boolean;
  finished_lesson boolean;
  finished_course boolean;
  new_id uuid;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() <> 'learner' then
    raise exception 'FORBIDDEN' using errcode = '42501'; -- INV-3: only learners take quizzes
  end if;
  if p_submission_id is null or p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  -- Shared lock: a teacher's save (exclusive lock on the lesson row) waits for a running submission, and the other way
  -- round, so a submission is graded against the old or the new questions, never a mix. Learners do not wait for each other.
  select * into l from public.lessons
  where id = p_lesson_id and center_id = public.current_center_id() and status = 'published'
  for share;
  if not found or not public.can_access_course(l.course_id) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select s.state, (s.completed_at is not null) into lesson_state, was_done
  from public.course_lesson_states(auth.uid(), l.course_id) s where s.lesson_id = l.id;
  if lesson_state is null then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if lesson_state = 'locked' then
    raise exception 'LESSON_LOCKED' using errcode = '55000'; -- BR-14
  end if;
  -- One learner, one lesson at a time: two submissions cannot both claim the completion.
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text || p_lesson_id::text, 0));

  -- E04-REQ-15: the same submission twice is one attempt.
  select * into existing from public.quiz_attempts where account_id = auth.uid() and submission_id = p_submission_id;
  if found then
    if existing.lesson_id <> p_lesson_id then
      raise exception 'BAD_REQUEST' using errcode = '22023';
    end if;
    return public.quiz_attempt_result(existing.id);
  end if;

  -- Shape of the submission (E04-REQ-08: every question needs an answer).
  if jsonb_array_length(p_items) = 0 then
    if exists (select 1 from public.questions where lesson_id = l.id) then
      raise exception 'QUESTIONS_CHANGED' using errcode = '55000';
    end if;
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) <> 'object' or jsonb_typeof(item -> 'answer_ids') <> 'array'
       or jsonb_typeof(item -> 'question_id') <> 'string' or jsonb_typeof(item -> 'chosen_answer_id') <> 'string' then
      raise exception 'BAD_REQUEST' using errcode = '22023';
    end if;
    begin
      qid := (item ->> 'question_id')::uuid;
    exception when invalid_text_representation then
      raise exception 'BAD_REQUEST' using errcode = '22023';
    end;
    if qid = any (seen_questions) or exists (
         select 1 from jsonb_array_elements(item -> 'answer_ids') x where jsonb_typeof(x) <> 'string') then
      raise exception 'BAD_REQUEST' using errcode = '22023';
    end if;
    seen_questions := seen_questions || qid;
    if not (item ->> 'chosen_answer_id') = any (select jsonb_array_elements_text(item -> 'answer_ids')) then
      raise exception 'BAD_REQUEST' using errcode = '22023';
    end if;
  end loop;

  -- E04-REQ-16, AD-45: the question ids and all answer ids must still be the current ones.
  if (select array_agg(x order by x) from unnest(seen_questions) x)
     is distinct from (select array_agg(id order by id) from public.questions where lesson_id = l.id) then
    raise exception 'QUESTIONS_CHANGED' using errcode = '55000';
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    qid := (item ->> 'question_id')::uuid;
    select * into q from public.questions where id = qid;
    select array_agg(x order by x) into shown_ids from jsonb_array_elements_text(item -> 'answer_ids') x;
    select array_agg(a ->> 'id' order by a ->> 'id') into current_ids from jsonb_array_elements(q.answers) a;
    if shown_ids is distinct from current_ids then
      raise exception 'QUESTIONS_CHANGED' using errcode = '55000';
    end if;
  end loop;

  -- Grade (AD-47) and keep the closed copy in the order the learner saw (AD-43).
  for item in select * from jsonb_array_elements(p_items) loop
    qid := (item ->> 'question_id')::uuid;
    chosen := item ->> 'chosen_answer_id';
    select qq.text, qq.answers, k.correct_answer_id, k.explanation into q
    from public.questions qq join public.question_answer_keys k on k.question_id = qq.id where qq.id = qid;
    select jsonb_agg(a order by array_position(
             (select array_agg(x) from jsonb_array_elements_text(item -> 'answer_ids') x), a ->> 'id'))
      into shown_answers from jsonb_array_elements(q.answers) a;
    total := total + 1;
    if chosen = q.correct_answer_id then
      correct := correct + 1;
    end if;
    stored := stored || jsonb_build_object(
      'question_id', qid, 'text', q.text, 'answers', shown_answers,
      'chosen_answer_id', chosen, 'correct_answer_id', q.correct_answer_id, 'explanation', q.explanation);
  end loop;
  pct := (correct * 100) / total;               -- whole percent, rounded down
  did_pass := correct * 100 >= total * 80;      -- exact ratio, never the rounded value
  finished_lesson := did_pass and not was_done;
  finished_course := finished_lesson and not exists (
    select 1 from public.course_lesson_states(auth.uid(), l.course_id) s
    where s.lesson_id <> l.id and s.state <> 'done');

  insert into public.quiz_attempts (center_id, account_id, lesson_id, submission_id, correct_count, total_count,
                                    score_percent, passed, completed_lesson, completed_course, items)
  values (l.center_id, auth.uid(), l.id, p_submission_id, correct, total, pct, did_pass, finished_lesson,
          finished_course, stored)
  returning id into new_id;
  if did_pass then
    perform public.record_lesson_completion(auth.uid(), l.id);
  end if;
  return public.quiz_attempt_result(new_id);
end $$;

-- E04-REQ-27, 30: the learner's latest attempt of an open lesson, or null.
create function public.get_latest_quiz_attempt(p_lesson_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  attempt_id uuid;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() <> 'learner' then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if not public.can_read_lesson(p_lesson_id) then
    if exists (
      select 1 from public.lessons x
      where x.id = p_lesson_id and x.center_id = public.current_center_id()
        and x.status = 'published' and public.can_access_course(x.course_id)
    ) then
      raise exception 'LESSON_LOCKED' using errcode = '55000';
    end if;
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  select a.id into attempt_id from public.quiz_attempts a
  where a.account_id = auth.uid() and a.lesson_id = p_lesson_id
  order by a.submitted_at desc, a.id desc limit 1;
  if attempt_id is null then
    return null;
  end if;
  return public.quiz_attempt_result(attempt_id);
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- get_lesson_content(): learners also get their quiz status (best score, attempts); admins get null. Still no correct
-- answer and no explanation (AD-29, AD-44).
create or replace function public.get_lesson_content(p_lesson_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  l public.lessons;
  n public.lesson_notes;
  quiz jsonb := null;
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
  if public.current_account_role() = 'learner' then
    select jsonb_build_object('attempt_count', count(*)::int, 'best_score_percent', max(a.score_percent))
    into quiz from public.quiz_attempts a where a.account_id = auth.uid() and a.lesson_id = l.id;
  end if;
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
      from public.questions q where q.lesson_id = l.id), '[]'::jsonb),
    'quiz', quiz
  );
end $$;

-- E04-REQ-31: the course path also shows the best score of each lesson the learner attempted.
drop function public.get_course_lessons(uuid);
create function public.get_course_lessons(p_course_id uuid)
returns table (
  lesson_id          uuid,
  lesson_number      int,
  name               text,
  short_description  text,
  state              text,
  is_next            boolean,
  first_hanzi        text,
  best_score_percent int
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
           ) end,
           s.best_score_percent
    from public.learner_lesson_progress(auth.uid(), p_course_id) s
    order by s.lesson_number;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Grants: hosted Supabase grants new functions to the app roles by default, so everything is revoked first.
revoke all on function
  public.quiz_attempts_closed(), public.learner_lesson_progress(uuid, uuid), public.quiz_attempt_result(uuid),
  public.save_question(uuid, uuid, text, jsonb, int, text), public.submit_quiz(uuid, uuid, jsonb),
  public.get_latest_quiz_attempt(uuid), public.get_lesson_content(uuid), public.get_course_lessons(uuid)
  from public, anon, authenticated, service_role;
grant execute on function
  public.save_question(uuid, uuid, text, jsonb, int, text), public.submit_quiz(uuid, uuid, jsonb),
  public.get_latest_quiz_attempt(uuid), public.get_lesson_content(uuid), public.get_course_lessons(uuid)
  to authenticated, service_role;
