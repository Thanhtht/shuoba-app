-- Migration 3: audit_log (insert-only, AD-23). Story 1 writes `account_created` from the Edge Function path.
-- `login_attempts` (lockout) arrives with story 1.3, audit triggers with story 1.4.

create table public.audit_log (
  id                   uuid primary key default gen_random_uuid(),
  center_id            uuid not null references public.centers (id) on delete restrict,
  actor_id             uuid not null references public.accounts (id) on delete restrict,
  action               text not null check (action in (
    'account_created', 'password_reset', 'device_limit_changed', 'access_end_date_changed',
    'enrollment_added', 'enrollment_removed', 'account_locked', 'account_unlocked',
    'account_anonymized', 'cohort_hidden', 'course_hidden'
  )),
  target_account_id    uuid references public.accounts (id) on delete restrict,
  target_enrollment_id uuid references public.enrollments (id) on delete restrict,
  target_cohort_id     uuid references public.cohorts (id) on delete restrict,
  -- AD-23: ids, dates and numbers only. Never names, usernames or phone numbers.
  details              jsonb not null default '{}'::jsonb,
  created_at           timestamptz not null default now()
);
create index audit_log_center_action_created_idx on public.audit_log (center_id, action, created_at);
