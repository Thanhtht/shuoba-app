-- Migration 2: courses, cohorts, enrollments with the course-match trigger (AD-21).

create table public.courses (
  id         uuid primary key default gen_random_uuid(),
  center_id  uuid not null references public.centers (id) on delete restrict,
  name       text not null check (btrim(name) <> ''),
  status     public.visibility_status not null default 'active',
  created_at timestamptz not null default now()
);
comment on table public.courses is 'E01 creates name-only courses; E02 adds content columns and tables.';

create table public.cohorts (
  id         uuid primary key default gen_random_uuid(),
  center_id  uuid not null references public.centers (id) on delete restrict,
  course_id  uuid not null references public.courses (id) on delete restrict,
  name       text not null check (btrim(name) <> ''),
  end_date   date not null,
  status     public.visibility_status not null default 'active',
  created_at timestamptz not null default now()
);
create index cohorts_center_status_idx on public.cohorts (center_id, status);

create table public.enrollments (
  id              uuid primary key default gen_random_uuid(),
  center_id       uuid not null references public.centers (id) on delete restrict,
  account_id      uuid not null references public.accounts (id) on delete restrict,
  course_id       uuid not null references public.courses (id) on delete restrict,
  cohort_id       uuid references public.cohorts (id) on delete restrict,
  access_end_date date not null,
  status          public.enrollment_status not null default 'active',
  created_via     public.enrollment_created_via not null default 'admin',
  created_at      timestamptz not null default now(),
  unique (account_id, cohort_id)
);
create index enrollments_account_status_idx on public.enrollments (account_id, status);

-- A cohort belongs to a course of the same center.
create function public.check_cohort_course_center() returns trigger
language plpgsql security definer set search_path = '' as $$
declare c_center uuid;
begin
  select center_id into c_center from public.courses where id = new.course_id;
  if c_center is distinct from new.center_id then
    raise exception 'cohort and course must belong to the same center' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger cohorts_course_center_match
  before insert or update of course_id, center_id on public.cohorts
  for each row execute function public.check_cohort_course_center();

-- AD-21: an enrollment's cohort must belong to the enrollment's course; account, course and cohort share the center.
create function public.check_enrollment_course_match() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a_center uuid;
  c_center uuid;
  k_course uuid;
  k_center uuid;
begin
  select center_id into a_center from public.accounts where id = new.account_id;
  select center_id into c_center from public.courses where id = new.course_id;
  if a_center is distinct from new.center_id or c_center is distinct from new.center_id then
    raise exception 'enrollment, account and course must belong to the same center' using errcode = '23514';
  end if;
  if new.cohort_id is not null then
    select course_id, center_id into k_course, k_center from public.cohorts where id = new.cohort_id;
    if k_course is distinct from new.course_id or k_center is distinct from new.center_id then
      raise exception 'cohort does not belong to the enrollment course' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;

create trigger enrollments_course_match
  before insert or update of account_id, course_id, cohort_id, center_id on public.enrollments
  for each row execute function public.check_enrollment_course_match();
