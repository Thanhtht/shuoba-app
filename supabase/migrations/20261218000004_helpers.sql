-- Migration 4: helpers current_center_id(), current_account_role(), is_session_active(), can_access_course().
-- Note: the arch-epic names the role helper `current_role()`; that name is a reserved SQL keyword,
-- so it is `current_account_role()` here.

-- Role and center come from the token's app metadata, which only Edge Functions set (arch spine "Backbones").
create function public.current_center_id() returns uuid
language sql stable set search_path = '' as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'center_id', '')::uuid
$$;

create function public.current_account_role() returns text
language sql stable set search_path = '' as $$
  select auth.jwt() -> 'app_metadata' ->> 'role'
$$;

-- AD-5, AD-24: true while the token's session exists in auth.sessions; for admin roles it must also have been
-- refreshed within 7 days. TQ-1: the last activity is read through to_jsonb() so a project without
-- `refreshed_at` falls back to `updated_at`, then `created_at`, without breaking the function.
create function public.is_session_active() returns boolean
language plpgsql stable security definer set search_path = '' set timezone = 'UTC' as $$
declare
  sid uuid;
  s jsonb;
  last_seen timestamptz;
begin
  begin
    sid := (auth.jwt() ->> 'session_id')::uuid;
  exception when others then
    return false;
  end;
  if sid is null or auth.uid() is null then
    return false;
  end if;

  select to_jsonb(x) into s from auth.sessions x where x.id = sid and x.user_id = auth.uid();
  if s is null then
    return false;
  end if;

  if (auth.jwt() -> 'app_metadata' ->> 'role') in ('admin', 'super_admin') then
    last_seen := coalesce(
      (s ->> 'refreshed_at')::timestamptz,
      (s ->> 'updated_at')::timestamptz,
      (s ->> 'created_at')::timestamptz
    );
    return last_seen is not null and last_seen > now() - interval '7 days';
  end if;
  return true;
end $$;

-- AD-6, INV-4: the one decision about course access. The access end date counts until the end of that day, Vietnam time.
create function public.can_access_course(p_course_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.enrollments e
    where e.account_id = auth.uid()
      and e.course_id = p_course_id
      and e.status = 'active'
      and (now() at time zone 'Asia/Ho_Chi_Minh')::date <= e.access_end_date
  )
$$;

revoke all on function public.current_center_id(), public.current_account_role(),
  public.is_session_active(), public.can_access_course(uuid) from public, anon;
grant execute on function public.current_center_id(), public.current_account_role(),
  public.is_session_active(), public.can_access_course(uuid) to authenticated, service_role;
