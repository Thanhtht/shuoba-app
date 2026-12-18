-- Migration 6: learner RPC get_my_courses() and the service-only function behind admin-create-account.
-- get_my_account() and change_my_phone() belong to story 1.3.

-- S03: one row per active enrollment: course name, cohort name, access end date, is_expired, days_left.
-- Expired enrollments are returned so the app can show them greyed (E01-REQ-15); the course row itself stays
-- hidden by RLS once the end date has passed (INV-4).
create function public.get_my_courses()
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
    raise exception 'SESSION_ENDED' using errcode = '28000';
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

revoke all on function public.get_my_courses() from public, anon;
grant execute on function public.get_my_courses() to authenticated;

-- Called only by admin-create-account (service role), after it made the auth user.
-- One transaction: account, enrollment (learners) and the `account_created` audit row (E01-REQ-24, E01-REQ-37).
-- Unique violations keep their constraint names (accounts_username_key, accounts_phone_key) for the caller.
create function public.admin_create_account_records(
  p_account_id uuid,
  p_center_id  uuid,
  p_role       text,
  p_full_name  text,
  p_username   text,
  p_phone      text,
  p_created_by uuid,
  p_cohort_id  uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  k public.cohorts;
begin
  if p_role not in ('learner', 'admin') then
    raise exception 'role must be learner or admin' using errcode = '22023';
  end if;

  if p_role = 'learner' then
    select * into k from public.cohorts
      where id = p_cohort_id and center_id = p_center_id and status = 'active';
    if not found then
      raise exception 'cohort not found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.accounts (id, center_id, role, full_name, username, phone, must_set_password, created_by)
  values (p_account_id, p_center_id, p_role::public.account_role, btrim(p_full_name), p_username, p_phone, true, p_created_by);

  if p_role = 'learner' then
    insert into public.enrollments (center_id, account_id, course_id, cohort_id, access_end_date)
    values (p_center_id, p_account_id, k.course_id, k.id, k.end_date);
  end if;

  -- AD-23: ids and the role only; no name, username or phone.
  insert into public.audit_log (center_id, actor_id, action, target_account_id, target_cohort_id, details)
  values (p_center_id, p_created_by, 'account_created', p_account_id, p_cohort_id,
          jsonb_build_object('role', p_role));
end $$;

revoke all on function public.admin_create_account_records(uuid, uuid, text, text, text, text, uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.admin_create_account_records(uuid, uuid, text, text, text, text, uuid, uuid)
  to service_role;
