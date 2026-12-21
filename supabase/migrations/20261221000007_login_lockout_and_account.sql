-- Migration 7 (story 1.3): login lockout, device limit and the learner's own account (S10).
-- login_attempts, record_login_attempt(), login_lockout_seconds(), end_oldest_sessions() are called only by the
-- `auth-login` Edge Function (service role). get_my_account() and change_my_phone() are called by the learner app.

-- AD-4: failed and successful logins per normalized identifier. No center_id and no policy: only the service role reads it.
create table public.login_attempts (
  id          uuid primary key default gen_random_uuid(),
  identifier  text not null,
  succeeded   boolean not null,
  created_at  timestamptz not null default now()
);
create index login_attempts_identifier_created_idx on public.login_attempts (identifier, created_at);
create index login_attempts_created_idx on public.login_attempts (created_at); -- for the 1-day purge
alter table public.login_attempts enable row level security;
revoke all on public.login_attempts from public, anon, authenticated;
-- An explicit deny-all policy (AD-2: every table has a policy). Only the service role reads and writes this table.
create policy login_attempts_no_app_access on public.login_attempts for all to anon, authenticated using (false) with check (false);

-- Records one attempt and deletes rows older than 1 day (arch-epic: purge rows older than 1 day).
create function public.record_login_attempt(p_identifier text, p_succeeded boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.login_attempts (identifier, succeeded) values (p_identifier, p_succeeded);
  delete from public.login_attempts where created_at < now() - interval '1 day';
end $$;

-- E01-REQ-07: seconds an identifier is refused, or 0. Looks at the failures since the last success; when the newest 10
-- fall within 15 minutes, the identifier is refused until 15 minutes after the newest of them.
-- Refused attempts are not recorded, so the pause never grows.
create function public.login_lockout_seconds(p_identifier text) returns int
language plpgsql stable security definer set search_path = '' as $$
declare
  failures timestamptz[];
begin
  select array_agg(f.created_at order by f.created_at desc) into failures
  from (
    select a.created_at
    from public.login_attempts a
    where a.identifier = p_identifier
      and not a.succeeded
      and a.created_at > coalesce(
        (select max(s.created_at) from public.login_attempts s where s.identifier = p_identifier and s.succeeded),
        '-infinity'::timestamptz)
    order by a.created_at desc
    limit 10
  ) f;

  if failures is null or cardinality(failures) < 10 then
    return 0;
  end if;
  if failures[1] - failures[10] > interval '15 minutes' then
    return 0;
  end if;
  return greatest(ceil(extract(epoch from (failures[1] + interval '15 minutes' - now())))::int, 0);
end $$;

-- E01-REQ-10, AD-24: keeps the newest `p_keep` sessions of an account (by creation time) and deletes the others.
-- Refresh tokens of a deleted session go with it (on delete cascade), so the old phone cannot renew its token.
create function public.end_oldest_sessions(p_account_id uuid, p_keep int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  removed int;
begin
  if p_keep < 1 then
    raise exception 'p_keep must be at least 1' using errcode = '22023';
  end if;
  with doomed as (
    select s.id
    from auth.sessions s
    where s.user_id = p_account_id
    order by s.created_at desc, s.id desc
    offset p_keep
  )
  delete from auth.sessions where id in (select id from doomed);
  get diagnostics removed = row_count;
  return removed;
end $$;

revoke all on function public.record_login_attempt(text, boolean), public.login_lockout_seconds(text),
  public.end_oldest_sessions(uuid, int) from public, anon, authenticated;
grant execute on function public.record_login_attempt(text, boolean), public.login_lockout_seconds(text),
  public.end_oldest_sessions(uuid, int) to service_role;

-- S10 and the app's own start-up check (E01-REQ-17): the signed-in account's details.
-- An ended session raises SESSION_ENDED instead of returning nothing (E01-REQ-11, E01-REQ-42).
create function public.get_my_account()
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
    raise exception 'SESSION_ENDED' using errcode = '28000';
  end if;
  return query
    select a.id, a.role::text, a.status::text, a.full_name, a.username::text, a.phone, a.must_set_password
    from public.accounts a
    where a.id = auth.uid() and a.center_id = public.current_center_id();
end $$;

-- E01-REQ-18, E01-REQ-19: replaces the login phone of the caller. The app sends a number already normalized to E.164.
-- Errors: SESSION_ENDED, PHONE_INVALID, PHONE_TAKEN (the message is the error code).
create function public.change_my_phone(p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_session_active() then
    raise exception 'SESSION_ENDED' using errcode = '28000';
  end if;
  if p_phone is null or p_phone !~ '^\+[1-9][0-9]{7,14}$' then
    raise exception 'PHONE_INVALID' using errcode = '22023';
  end if;
  if exists (select 1 from public.accounts a where a.phone = p_phone and a.id <> auth.uid()) then
    raise exception 'PHONE_TAKEN' using errcode = '23505';
  end if;
  begin
    update public.accounts set phone = p_phone
    where id = auth.uid() and center_id = public.current_center_id() and role = 'learner' and status = 'active';
  exception when unique_violation then
    raise exception 'PHONE_TAKEN' using errcode = '23505';
  end;
  if not found then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
end $$;

revoke all on function public.get_my_account(), public.change_my_phone(text) from public, anon;
grant execute on function public.get_my_account(), public.change_my_phone(text) to authenticated;
