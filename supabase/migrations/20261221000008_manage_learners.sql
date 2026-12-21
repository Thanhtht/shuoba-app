-- Migration 8 (story 1.4): teachers manage learners and their access dates.
-- Audit triggers (E01-REQ-37), enroll / lock / reset / anonymize helpers, locked-aware session errors (E01-REQ-46)
-- and the audit page query. No table gets a delete grant (BR-13).

-- E01-REQ-46: a lock deletes the account's sessions, but the access token stays valid for up to an hour. While it
-- does, a refused request tells a locked account (ACCOUNT_LOCKED) from a session ended by a newer login (SESSION_ENDED).
create function public.raise_session_problem() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if exists (select 1 from public.accounts a where a.id = auth.uid() and a.status = 'locked') then
    raise exception 'ACCOUNT_LOCKED' using errcode = '28000';
  end if;
  raise exception 'SESSION_ENDED' using errcode = '28000';
end $$;
revoke all on function public.raise_session_problem() from public, anon;
grant execute on function public.raise_session_problem() to authenticated;

create or replace function public.get_my_courses()
returns table (
  enrollment_id   uuid,
  course_id       uuid,
  course_name     text,
  cohort_id       uuid,
  cohort_name     text,
  access_end_date date,
  is_expired      boolean,
  days_left       int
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
           greatest(e.access_end_date - today, 0)
    from public.enrollments e
    join public.courses c on c.id = e.course_id
    left join public.cohorts k on k.id = e.cohort_id
    where e.account_id = auth.uid()
      and e.center_id = public.current_center_id()
      and e.status = 'active'
    order by e.access_end_date desc, c.name;
end $$;

create or replace function public.get_my_account()
returns table (
  id                uuid,
  role              text,
  status            text,
  full_name         text,
  username          text,
  phone             text,
  must_set_password boolean
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  return query
    select a.id, a.role::text, a.status::text, a.full_name, a.username::text, a.phone, a.must_set_password
    from public.accounts a
    where a.id = auth.uid() and a.center_id = public.current_center_id();
end $$;

-- ---------------------------------------------------------------------------------------------------------------
-- Audit triggers (E01-REQ-37, AD-23): ids, dates and numbers only. They log only a signed-in actor; writes made by
-- the service role (account creation, reset, anonymize) are logged by their own code.
create function public.audit_accounts_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.device_limit is distinct from old.device_limit then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
    values (new.center_id, auth.uid(), 'device_limit_changed', new.id,
            jsonb_build_object('from', old.device_limit, 'to', new.device_limit));
  end if;
  return new;
end $$;
create trigger accounts_audit_update after update of device_limit on public.accounts
  for each row execute function public.audit_accounts_update();

create function public.audit_enrollments_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    return new;
  end if;
  if tg_op = 'INSERT' then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, target_enrollment_id, target_cohort_id, details)
    values (new.center_id, auth.uid(), 'enrollment_added', new.account_id, new.id, new.cohort_id,
            jsonb_build_object('course_id', new.course_id, 'access_end_date', new.access_end_date));
    return new;
  end if;
  if new.access_end_date is distinct from old.access_end_date then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, target_enrollment_id, target_cohort_id, details)
    values (new.center_id, auth.uid(), 'access_end_date_changed', new.account_id, new.id, new.cohort_id,
            jsonb_build_object('from', old.access_end_date, 'to', new.access_end_date));
  end if;
  if new.status is distinct from old.status then
    insert into public.audit_log (center_id, actor_id, action, target_account_id, target_enrollment_id, target_cohort_id, details)
    values (new.center_id, auth.uid(),
            case when new.status = 'removed' then 'enrollment_removed' else 'enrollment_added' end,
            new.account_id, new.id, new.cohort_id, jsonb_build_object('course_id', new.course_id));
  end if;
  return new;
end $$;
create trigger enrollments_audit after insert or update on public.enrollments
  for each row execute function public.audit_enrollments_change();

create function public.audit_cohorts_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.status = 'hidden' and old.status is distinct from 'hidden' then
    insert into public.audit_log (center_id, actor_id, action, target_cohort_id, details)
    values (new.center_id, auth.uid(), 'cohort_hidden', new.id, '{}'::jsonb);
  end if;
  return new;
end $$;
create trigger cohorts_audit_update after update of status on public.cohorts
  for each row execute function public.audit_cohorts_update();

create function public.audit_courses_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and new.status = 'hidden' and old.status is distinct from 'hidden' then
    insert into public.audit_log (center_id, actor_id, action, details)
    values (new.center_id, auth.uid(), 'course_hidden', jsonb_build_object('course_id', new.id));
  end if;
  return new;
end $$;
create trigger courses_audit_update after update of status on public.courses
  for each row execute function public.audit_courses_update();

revoke all on function public.audit_accounts_update(), public.audit_enrollments_change(),
  public.audit_cohorts_update(), public.audit_courses_update() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- E01-REQ-27: adds an existing learner to a Lớp; access ends on the Lớp's end date. Re-adds a removed enrollment.
create function public.enroll_learner(p_account_id uuid, p_cohort_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  k public.cohorts;
  e public.enrollments;
  new_id uuid;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() not in ('admin', 'super_admin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  select * into k from public.cohorts
    where id = p_cohort_id and center_id = public.current_center_id() and status = 'active';
  if not found
     or not exists (select 1 from public.accounts a
                    where a.id = p_account_id and a.center_id = public.current_center_id()
                      and a.role = 'learner' and a.status <> 'anonymized') then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;

  select * into e from public.enrollments where account_id = p_account_id and cohort_id = p_cohort_id;
  if found then
    if e.status = 'active' then
      return e.id;
    end if;
    update public.enrollments set status = 'active', access_end_date = k.end_date where id = e.id;
    return e.id;
  end if;
  insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date)
  values (k.center_id, p_account_id, k.course_id, k.id, k.end_date)
  returning id into new_id;
  return new_id;
end $$;

-- E01-REQ-34, E01-REQ-45: locks or unlocks an account; a lock ends its sessions at once (AD-24).
-- Only a super_admin may target an admin account (AD-19); nobody locks themselves.
create function public.set_account_status(p_account_id uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  target public.accounts;
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() not in ('admin', 'super_admin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if p_status not in ('active', 'locked') then
    raise exception 'BAD_REQUEST' using errcode = '22023';
  end if;
  select * into target from public.accounts where id = p_account_id and center_id = public.current_center_id();
  if not found or target.status = 'anonymized' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if target.id = auth.uid()
     or (target.role <> 'learner' and public.current_account_role() <> 'super_admin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  if target.status::text = p_status then
    return;
  end if;

  update public.accounts set status = p_status::public.account_status where id = target.id;
  if p_status = 'locked' then
    delete from auth.sessions where user_id = target.id;
  end if;
  insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
  values (target.center_id, auth.uid(),
          case when p_status = 'locked' then 'account_locked' else 'account_unlocked' end,
          target.id, '{}'::jsonb);
end $$;

-- E01-REQ-32: called by admin-reset-password after it set the new password in Supabase Auth.
-- The learner must set a personal password again, every session ends, and the reset is logged (OKR-6).
create function public.reset_password_records(p_target_id uuid, p_actor_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  target public.accounts;
begin
  select * into target from public.accounts where id = p_target_id;
  if not found or target.status = 'anonymized' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  update public.accounts set must_set_password = true where id = target.id;
  delete from auth.sessions where user_id = target.id;
  insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
  values (target.center_id, p_actor_id, 'password_reset', target.id, '{}'::jsonb);
end $$;

-- E01-REQ-35, AD-18: erases name, phone and login; enrollments and records keep the same account id.
-- Returns the anonymous login label. The Edge Function then bans the auth user and replaces its email and password.
create function public.anonymize_account_records(p_target_id uuid, p_actor_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  target public.accounts;
  label text := 'deleted-' || substr(md5(gen_random_uuid()::text), 1, 8);
begin
  select * into target from public.accounts where id = p_target_id;
  if not found or target.status = 'anonymized' then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  perform set_config('shuoba.allow_username_change', 'on', true);
  update public.accounts
     set full_name = 'Học viên đã xoá', username = label, phone = null, status = 'anonymized',
         must_set_password = false, anonymized_at = now()
   where id = target.id;
  perform set_config('shuoba.allow_username_change', 'off', true);
  delete from auth.sessions where user_id = target.id;
  insert into public.audit_log (center_id, actor_id, action, target_account_id, details)
  values (target.center_id, p_actor_id, 'account_anonymized', target.id, '{}'::jsonb);
  return label;
end $$;

revoke all on function public.reset_password_records(uuid, uuid), public.anonymize_account_records(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.reset_password_records(uuid, uuid), public.anonymize_account_records(uuid, uuid)
  to service_role;
revoke all on function public.enroll_learner(uuid, uuid), public.set_account_status(uuid, text) from public, anon;
grant execute on function public.enroll_learner(uuid, uuid), public.set_account_status(uuid, text) to authenticated;

-- Audit page: the latest rows of the caller's center with the names of the teacher and the learner (live, so an
-- anonymized learner shows the anonymous name). Names stay out of audit_log itself (AD-23).
create function public.get_audit_log(p_limit int default 200)
returns table (
  id            uuid,
  created_at    timestamptz,
  action        text,
  actor_name    text,
  target_name   text,
  details       jsonb
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    perform public.raise_session_problem();
  end if;
  if public.current_account_role() not in ('admin', 'super_admin') then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return query
    select l.id, l.created_at, l.action, actor.full_name, target.full_name, l.details
    from public.audit_log l
    left join public.accounts actor on actor.id = l.actor_id
    left join public.accounts target on target.id = l.target_account_id
    where l.center_id = public.current_center_id()
    order by l.created_at desc, l.id desc
    limit least(greatest(p_limit, 1), 500);
end $$;
revoke all on function public.get_audit_log(int) from public, anon;
grant execute on function public.get_audit_log(int) to authenticated;
