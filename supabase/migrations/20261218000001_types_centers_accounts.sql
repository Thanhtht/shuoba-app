-- Migration 1: types, centers, accounts (E01 arch-epic, "Data schema and migrations").
-- Forward-only. A development project reset (`supabase db reset`) is the rollback.

create extension if not exists citext with schema extensions;

create type public.account_role as enum ('learner', 'admin', 'super_admin');
create type public.account_status as enum ('active', 'locked', 'anonymized');
create type public.account_created_via as enum ('admin');          -- later: 'self_signup' (AD-14)
create type public.visibility_status as enum ('active', 'hidden');  -- courses and cohorts (AD-10, no hard delete)
create type public.enrollment_status as enum ('active', 'removed');
create type public.enrollment_created_via as enum ('admin');        -- later: 'purchase' (AD-14)

create table public.centers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);
comment on table public.centers is 'Training centers. Created by a repo script (supabase/seed), never by a screen.';

-- `accounts` holds no password and no hash (BR-05): secrets live only in Supabase Auth.
create table public.accounts (
  id                uuid primary key references auth.users (id) on delete restrict,
  center_id         uuid not null references public.centers (id) on delete restrict,
  role              public.account_role not null,
  full_name         text not null check (btrim(full_name) <> ''),
  username          extensions.citext not null,
  phone             text,
  status            public.account_status not null default 'active',
  device_limit      int not null default 1 check (device_limit >= 1),
  must_set_password boolean not null default true,
  created_via       public.account_created_via not null default 'admin',
  created_by        uuid references public.accounts (id) on delete restrict,
  created_at        timestamptz not null default now(),
  anonymized_at     timestamptz,
  -- BR-02a: 3-30 unaccented letters, digits, ".", "_", "-"; stored lower case. Same rule as packages/shared.
  constraint accounts_username_format check (
    username::text = lower(username::text) and username::text ~ '^[a-z0-9._-]{3,30}$'
  ),
  -- E.164 (arch spine convention for phone numbers).
  constraint accounts_phone_format check (phone is null or phone ~ '^\+[1-9][0-9]{7,14}$')
);

-- AD-22: login names are unique across all centers, without regard to case.
alter table public.accounts add constraint accounts_username_key unique (username);
create unique index accounts_phone_key on public.accounts (phone) where phone is not null;
create index accounts_center_role_status_idx on public.accounts (center_id, role, status);

-- BR-02a: nobody changes a username after creation (anonymization in story 1.4 runs through its own function).
create function public.reject_username_change() returns trigger
language plpgsql as $$
begin
  if new.username is distinct from old.username
     and coalesce(current_setting('shuoba.allow_username_change', true), '') <> 'on' then
    raise exception 'username cannot be changed' using errcode = '42501';
  end if;
  return new;
end $$;

create trigger accounts_username_is_permanent
  before update on public.accounts
  for each row execute function public.reject_username_change();
