-- Migration 5: row-level security on every table (AD-2, AD-17, AD-19, AD-23, BR-05, BR-06, BR-13).
-- Pattern: every policy requires is_session_active() and center_id = current_center_id().
-- Nobody gets DELETE (BR-13). Only Edge Functions (service_role) write login columns (AD-19).

alter table public.centers     enable row level security;
alter table public.accounts    enable row level security;
alter table public.courses     enable row level security;
alter table public.cohorts     enable row level security;
alter table public.enrollments enable row level security;
alter table public.audit_log   enable row level security;

-- Start from nothing, then grant exactly what the apps need.
revoke all on public.centers, public.accounts, public.courses, public.cohorts, public.enrollments, public.audit_log
  from anon, authenticated;
grant all on public.centers, public.accounts, public.courses, public.cohorts, public.enrollments, public.audit_log
  to service_role;

grant select on public.centers, public.accounts, public.courses, public.cohorts, public.enrollments, public.audit_log
  to authenticated;
-- Admin websites change only non-login columns of accounts (arch-epic "Row-level security pattern").
grant update (full_name, device_limit) on public.accounts to authenticated;
grant insert (center_id, name, status), update (name, status) on public.courses to authenticated;
grant insert (center_id, course_id, name, end_date, status), update (name, end_date, status) on public.cohorts to authenticated;
grant insert (center_id, account_id, course_id, cohort_id, access_end_date, status), update (access_end_date, status)
  on public.enrollments to authenticated;
-- audit_log: select only. No insert, update or delete for any app role (AD-23).

-- centers: everybody in the center sees their own center.
create policy centers_select_own on public.centers for select to authenticated
  using (public.is_session_active() and id = public.current_center_id());

-- accounts
create policy accounts_select_self on public.accounts for select to authenticated
  using (public.is_session_active() and center_id = public.current_center_id() and id = auth.uid());

create policy accounts_select_admin on public.accounts for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
    and (role = 'learner' or public.current_account_role() = 'super_admin')
  );

create policy accounts_update_admin on public.accounts for update to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
    and (role = 'learner' or public.current_account_role() = 'super_admin')
  )
  with check (
    center_id = public.current_center_id()
    and (role = 'learner' or public.current_account_role() = 'super_admin')
  );

-- courses
create policy courses_select_admin on public.courses for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy courses_select_learner on public.courses for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.can_access_course(id)  -- BR-06, INV-4
  );
create policy courses_insert_admin on public.courses for insert to authenticated
  with check (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy courses_update_admin on public.courses for update to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  )
  with check (center_id = public.current_center_id());

-- cohorts (learners read cohort names only through get_my_courses())
create policy cohorts_select_admin on public.cohorts for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy cohorts_insert_admin on public.cohorts for insert to authenticated
  with check (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy cohorts_update_admin on public.cohorts for update to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  )
  with check (center_id = public.current_center_id());

-- enrollments
create policy enrollments_select_admin on public.enrollments for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy enrollments_select_own on public.enrollments for select to authenticated
  using (public.is_session_active() and center_id = public.current_center_id() and account_id = auth.uid());
create policy enrollments_insert_admin on public.enrollments for insert to authenticated
  with check (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
create policy enrollments_update_admin on public.enrollments for update to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  )
  with check (center_id = public.current_center_id());

-- audit_log: admins read their center's rows. There is no insert, update or delete policy (AD-23).
create policy audit_log_select_admin on public.audit_log for select to authenticated
  using (
    public.is_session_active() and center_id = public.current_center_id()
    and public.current_account_role() in ('admin', 'super_admin')
  );
