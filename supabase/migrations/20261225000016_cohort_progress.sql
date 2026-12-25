-- Migration 16 (epic 4, story 2): the teacher follows a Lớp. Lớp overview (A09), learner progress (A07) and the audit
-- row for a name change. Forward-only. Design: epic-quizzes-progress-monitoring/arch-epic (AD-47, AD-49).
-- Every number comes from the completion records and quiz_attempts through learner_lesson_progress() (AD-49), so the
-- overview, the learner page and the Excel file cannot disagree (E04-REQ-59).

-- ---------------------------------------------------------------------------------------------------------------
-- E04-REQ-52: a name change leaves an audit row. Ids only, never the name itself (AD-23).
alter table public.audit_log drop constraint audit_log_action_check;
alter table public.audit_log add constraint audit_log_action_check check (action in (
  'account_created', 'password_reset', 'device_limit_changed', 'access_end_date_changed',
  'enrollment_added', 'enrollment_removed', 'account_locked', 'account_unlocked',
  'account_anonymized', 'cohort_hidden', 'course_hidden',
  'course_shown', 'lesson_published', 'lesson_hidden', 'lesson_shown', 'lesson_deleted',
  'full_name_changed'
));

create or replace function public.audit_accounts_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.device_limit is distinct from old.device_limit then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
    values (new.center_id, auth.uid(), 'device_limit_changed', new.id,
            jsonb_build_object('from', old.device_limit, 'to', new.device_limit));
  end if;
  if auth.uid() is not null and new.full_name is distinct from old.full_name then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
    values (new.center_id, auth.uid(), 'full_name_changed', new.id, '{}'::jsonb);
  end if;
  return new;
end $$;
drop trigger accounts_audit_update on public.accounts;
create trigger accounts_audit_update after update of device_limit, full_name on public.accounts
  for each row execute function public.audit_accounts_update();

-- ---------------------------------------------------------------------------------------------------------------
-- E04-REQ-35..49, E04-REQ-64, E04-REQ-55..58: the Lớp overview, one reply for the page and for the Excel file.
-- Days are calendar days in Vietnam time (UTC+7). Study = a lesson completion or a submitted quiz in any lesson of the
-- course, hidden lessons included, passed or not (E04-REQ-39). Idle days count from the later of the last study and the
-- enrollment date (E04-REQ-43). Status, first match wins: expired, locked, password_not_set, finished, behind, studying.
-- Removed enrollments and anonymized accounts are left out. Order: slowest first; finished, expired, locked last.
create function public.get_cohort_progress(p_cohort_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  k      public.cohorts;
  today  date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  result jsonb;
begin
  perform public.require_admin();
  select * into k from public.cohorts c where c.id = p_cohort_id and c.center_id = public.current_center_id();
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  with published as (
    select l.id, l.name,
           row_number() over (order by l.position, l.created_at, l.id)::int as n
    from public.lessons l
    where l.course_id = k.course_id and l.status = 'published'
  ),
  members as (
    select e.id as enrollment_id, e.account_id, e.access_end_date, e.created_at as enrolled_at,
           a.full_name, a.username::text as username, a.phone, a.status as account_status, a.must_set_password
    from public.enrollments e
    join public.accounts a on a.id = e.account_id
    where e.cohort_id = k.id and e.status = 'active' and e.center_id = k.center_id and a.status <> 'anonymized'
  ),
  progress as (
    select m.enrollment_id,
           count(*)::int as lessons_total,
           (count(*) filter (where p.state = 'done'))::int as lessons_done,
           max(p.lesson_number) filter (where p.is_next) as current_lesson_number,
           coalesce(jsonb_agg(jsonb_build_object(
             'lesson_id', p.lesson_id, 'completed', p.completed_at is not null, 'best_score_percent', p.best_score_percent
           ) order by p.lesson_number), '[]'::jsonb) as cells
    from members m
    cross join lateral public.learner_lesson_progress(m.account_id, k.course_id) p
    group by m.enrollment_id
  ),
  study as (
    select m.enrollment_id,
           max(x.at) as last_study_at
    from members m
    cross join lateral (
      select c.completed_at as at
      from public.lesson_completions c join public.lessons l on l.id = c.lesson_id
      where c.account_id = m.account_id and l.course_id = k.course_id
      union all
      select q.submitted_at
      from public.quiz_attempts q join public.lessons l on l.id = q.lesson_id
      where q.account_id = m.account_id and l.course_id = k.course_id
    ) x
    group by m.enrollment_id
  ),
  latest as (
    select distinct on (q.account_id) q.account_id, q.score_percent, q.passed
    from public.quiz_attempts q join public.lessons l on l.id = q.lesson_id
    where l.course_id = k.course_id and q.account_id in (select account_id from members)
    order by q.account_id, q.submitted_at desc, q.id
  ),
  rows_ as (
    select m.*, coalesce(pr.lessons_total, 0) as lessons_total, coalesce(pr.lessons_done, 0) as lessons_done,
           pr.current_lesson_number, coalesce(pr.cells, '[]'::jsonb) as cells,
           s.last_study_at, la.score_percent as latest_score_percent, la.passed as latest_passed,
           today - greatest((s.last_study_at at time zone 'Asia/Ho_Chi_Minh')::date,
                            (m.enrolled_at at time zone 'Asia/Ho_Chi_Minh')::date) as idle_days,
           today - (s.last_study_at at time zone 'Asia/Ho_Chi_Minh')::date as days_since_study
    from members m
    left join progress pr on pr.enrollment_id = m.enrollment_id
    left join study s on s.enrollment_id = m.enrollment_id
    left join latest la on la.account_id = m.account_id
  ),
  statused as (
    select r.*,
           case
             when r.access_end_date < today then 'expired'
             when r.account_status = 'locked' then 'locked'
             when r.must_set_password then 'password_not_set'
             when r.lessons_total > 0 and r.lessons_done = r.lessons_total then 'finished'
             when r.idle_days >= 7 then 'behind'
             else 'studying'
           end as status
    from rows_ r
  )
  select jsonb_build_object(
    'cohort', jsonb_build_object(
      'id', k.id, 'name', k.name, 'end_date', k.end_date,
      'course_name', (select c.name from public.courses c where c.id = k.course_id)
    ),
    'lessons', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'number', p.n, 'name', p.name) order by p.n) from published p), '[]'::jsonb),
    'learners', coalesce((
      select jsonb_agg(jsonb_build_object(
        'account_id', s.account_id,
        'enrollment_id', s.enrollment_id,
        'full_name', s.full_name,
        'username', s.username,
        'phone', s.phone,
        'access_end_date', s.access_end_date,
        'ends_soon', s.access_end_date >= today and s.access_end_date <= today + 7,
        'status', s.status,
        'idle_days', s.idle_days,
        'days_since_study', s.days_since_study,
        'last_study_at', s.last_study_at,
        'started', s.last_study_at is not null,
        'current_lesson_number', s.current_lesson_number,
        'lessons_done', s.lessons_done,
        'lessons_total', s.lessons_total,
        'latest_score_percent', s.latest_score_percent,
        'latest_passed', s.latest_passed,
        'cells', s.cells
      ) order by (s.status in ('finished', 'expired', 'locked')), s.idle_days desc, s.full_name, s.account_id)
      from statused s
    ), '[]'::jsonb)
  ) into result;
  return result;
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- E04-REQ-50, E04-REQ-51: one learner's progress per actively enrolled course (expired access included).
create function public.get_learner_progress(p_account_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  target public.accounts;
begin
  perform public.require_admin();
  select * into target from public.accounts a
  where a.id = p_account_id and a.center_id = public.current_center_id() and a.role = 'learner';
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if target.status = 'anonymized' then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'enrollment_id', e.id,
      'course_id', c.id,
      'course_name', c.name,
      'cohort_name', k.name,
      'lessons', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'lesson_id', p.lesson_id, 'lesson_number', p.lesson_number, 'name', p.name,
          'completed_at', p.completed_at, 'best_score_percent', p.best_score_percent, 'attempt_count', p.attempt_count
        ) order by p.lesson_number), '[]'::jsonb)
        from public.learner_lesson_progress(e.account_id, e.course_id) p
      )
    ) order by e.created_at, e.id)
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    left join public.cohorts k on k.id = e.cohort_id
    where e.account_id = target.id and e.status = 'active' and e.center_id = target.center_id
  ), '[]'::jsonb);
end $$;

revoke all on function public.get_cohort_progress(uuid), public.get_learner_progress(uuid) from public, anon;
grant execute on function public.get_cohort_progress(uuid), public.get_learner_progress(uuid) to authenticated;
