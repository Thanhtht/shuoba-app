---
title: "A teacher manages learners and their access dates"
type: feature
ticket: 'story-a-teacher-manages-learners-and-their-access-dates'
created: '2026-12-21'
status: in-review
baseline_revision: '46da7057ff5c8a31f5156a7edeb3e001e9e73a6d'
route: full
route_source: auto
risk: medium
review: quick
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-15, E01-REQ-16, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-35, E01-REQ-37, E01-REQ-40, E01-REQ-43, E01-REQ-45, E01-REQ-46, OKR-1, OKR-6, BR-05, BR-06, INV-4, BR-13

**Problem:** After story 1 a teacher can create learners but cannot find them, change their access, reset a password, lock or anonymize them, and nothing is logged.

**Approach:** Add migration 8 (audit triggers, `set_account_status`, `enroll_learner`, reset/anonymize record helpers, locked-aware session errors), two Edge Functions (`admin-reset-password`, `admin-anonymize-account`), admin pages A05 learner list, A07 learner detail, hide-Lớp and a read-only audit page, the learner app's expired / ending-soon / locked messages, and an acceptance checklist document.

## Boundaries & Constraints

**Always:** BR-05 (a reset password appears once, only the hash is stored), BR-06 / INV-4 (`can_access_course` is the one access rule; end date counts to the end of the day, UTC+7), BR-13 (no delete grant anywhere). AD-19 (only Edge Functions change passwords and the `anonymized` status), AD-23 (audit `details` hold ids, dates and numbers only), AD-24 (reset, lock and anonymize delete the account's `auth.sessions`). Only a `super_admin` may target an admin account. All screen text comes from the `vi` files.

**Never:** progress columns or Excel export on the Lớp overview (epic-quizzes-progress-monitoring); an in-app delete button; teacher accounts screen (story 1.5, ref 1.5); changing the login or device-limit logic of story 1.3.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-28 | Search and filter | Teacher types "lan", picks Lớp K1 or status Khoá | A05 lists only matching learners | Empty result shows an empty message |
| E01-REQ-27 | Enroll existing | Teacher adds Lan to Lớp K2 | Enrollment ends on K2's end date; audit `enrollment_added` | `NOT_FOUND` for another center's Lớp |
| E01-REQ-30 | Extend access | Teacher confirms a new end date | Applied at once; audit `access_end_date_changed` | Confirmation names the new date |
| E01-REQ-31 | Remove enrollment | Teacher confirms removal | `can_access_course` is false at once; audit `enrollment_removed` | No error expected |
| E01-REQ-15 | Expired | End date was yesterday (UTC+7) | Course greyed "Hết hạn"; tapping it shows the expired message | No error expected |
| E01-REQ-16 | Ending soon | 7 days left / 8 days left | Yellow bar shows / does not show | No error expected |
| E01-REQ-32 | Reset password | Teacher confirms | New one-time password shown once; sessions ended; learner must set a new password; audit `password_reset` | `FORBIDDEN` for a teacher targeting an admin |
| E01-REQ-33 | Device limit | Teacher confirms 2 | Applies from the next login; audit `device_limit_changed` | Value below 1 refused |
| E01-REQ-34, 45, 46 | Lock | Teacher confirms lock while Lan studies | Sessions end; Lan's phone shows "Tài khoản đã bị tạm khoá…"; login refused | Unlock restores login |
| E01-REQ-34 | Hide Lớp | Teacher confirms | Lớp leaves the default list; records stay | Delete is never offered or granted (BR-13) |
| E01-REQ-35 | Anonymize | Teacher types the username to confirm | Name, phone, login erased; enrollments stay under "Học viên đã xoá"; audit `account_anonymized` | `CONFIRMATION_MISMATCH` |
| E01-REQ-37, 40 | Audit | Three resets this month | Three audit rows name the teacher; monthly count query returns 3 | Audit rows cannot be updated or deleted |

</frozen-after-approval>

## Code Map

- `supabase/migrations/20261221000007_*.sql` -- latest; add `20261221000008_manage_learners.sql`. `is_session_active()` / `get_my_courses()` / `get_my_account()` raise `SESSION_ENDED` (errcode 28000); redefine them to raise `ACCOUNT_LOCKED` when the token's account is locked.
- `supabase/migrations/20261218000005_rls_policies.sql` -- admins already update `accounts(full_name, device_limit)`, `enrollments(access_end_date, status)`, `cohorts/courses(status)`; audit_log is select-only; no delete grant. Reuse as is.
- `supabase/functions/admin-create-account/{handler,index}.ts` and `auth-login` -- pattern: `handleX(req, deps)` with injected deps and a Deno `index.ts`; copy for the two new functions. `_shared/http.ts` `STATUS_BY_CODE` already has `CONFIRMATION_MISMATCH`, `NOT_FOUND`.
- `supabase/tests/database/03_session_active.test.sql`, `06_account_creation.test.sql` -- pgTAP fixture style for the new `08_*.test.sql` (cannot run here; no Docker).
- `apps/admin/src/{lib/api.ts,App.tsx,components/Layout.tsx,pages/CohortListPage.tsx,i18n/vi.ts,test-utils.tsx}` -- `AdminApi` interface + `createSupabaseApi`; fake `makeApi` in tests; `OneTimePasswordDialog` and `Modal` reused.
- `apps/learner/src/{pages/CourseListPage.tsx,auth/AuthProvider.tsx,pages/LoginPage.tsx,i18n/vi.ts,lib/api.ts}` -- course cards already grey expired; add bar, expired message, locked notice. `rpcError` maps the SQL message to an error code.
- `packages/shared/src/db/types.ts` -- row types; add audit row type if needed. `docs/operations.md` -- deploy steps (new functions in `deploy-dev.yml`).

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261221000008_manage_learners.sql` -- audit triggers, `enroll_learner`, `set_account_status`, `reset_password_records`, `anonymize_account_records`, locked-aware errors, `get_audit_log` view helper -- E01-REQ-27, 31, 34, 35, 37, 40, 45, 46
- [x] `supabase/tests/database/08_manage_learners.test.sql` -- pgTAP for access end date, removal, lock, audit rows, monthly reset count, no delete, anonymize -- matrix rows
- [x] `supabase/functions/admin-reset-password/*`, `admin-anonymize-account/*` + Vitest handlers -- E01-REQ-32, 35, 44
- [x] `.github/workflows/deploy-dev.yml`, `docs/operations.md` -- deploy the two new functions
- [x] `apps/admin/src/lib/api.ts`, `i18n/vi.ts`, `components/ConfirmDialog.tsx` -- new API methods and texts -- E01-REQ-27..35
- [x] `apps/admin/src/pages/{LearnerListPage,LearnerDetailPage,AuditLogPage}.tsx`, `App.tsx`, `Layout.tsx`, `CohortListPage.tsx` (hide) + tests -- E01-REQ-28, 29, 30..35, 37
- [x] `apps/learner/src/pages/CourseListPage.tsx`, `AuthProvider.tsx`, `LoginPage.tsx`, `i18n/vi.ts` + tests -- E01-REQ-15, 16, 46
- [x] `docs/acceptance-checklist-e01.md` -- BRD function pass/fail table -- E01-REQ-43

**Acceptance Criteria:**
- E01-REQ-37: WHEN a teacher creates an account, resets a password, or changes a device limit, access date or status, the system shall add an audit row naming the teacher.
- E01-REQ-40: WHEN the monthly reset count query runs, it shall count distinct `target_account_id` of `password_reset` rows per month.
- E01-REQ-34: IF anyone tries to delete a course, Lớp or learner, THEN the database shall refuse.
- E01-REQ-43: WHEN this story ends, the acceptance checklist shall mark each BRD required function delivered by E01 as passed or failed.

## Implementation Notes

- Built directly (no subagent). The pgTAP file `08_manage_learners.test.sql` was also run against a scratch Postgres 16 with stubbed `auth` objects and a small pgTAP stand-in: all 17 checks pass. Real pgTAP still runs in CI.
- Added `get_audit_log()` because an ordinary teacher cannot read other teachers' names through the accounts policies.
- A password reset sends the learner's old phone back to S01 with the "other phone" message (same SESSION_ENDED path); a lock shows the locked message while the access token is still valid (up to 1 hour).
- Name editing (BRD QT-10) has no screen; noted in `docs/acceptance-checklist-e01.md`.
- The review step was a single manual read of the diff, not a multi-reviewer run.

## Plan Change Log

## Review Triage Log

## Design Notes

- **Audit by trigger:** triggers on `accounts`, `enrollments`, `cohorts`, `courses` write the rows with `actor_id = auth.uid()` and skip when it is null (service-role writes such as account creation log themselves). A teacher's direct table write cannot skip the log.
- **Locked learner (E01-REQ-46):** a lock deletes the sessions, but the access token stays valid for up to an hour. While it does, `get_my_courses()` / `get_my_account()` see the account is locked and raise `ACCOUNT_LOCKED` instead of `SESSION_ENDED`, so the phone shows the locked message. After the token expires the phone just returns to S01; the next login answers `ACCOUNT_LOCKED`.
- **Anonymize:** SQL helper edits `accounts` (sets `shuoba.allow_username_change`); the Edge Function bans the auth user and replaces its email and password with random values. Confirmation is typing the learner's username (arch-epic `confirm_username`).
- **Audit page:** a small read-only A-page lists the latest 200 rows with teacher name and action; the Verify step needs it ("the audit log lists all three actions with his name").

## Verification

**Commands:**
- `pnpm -r lint && pnpm -r test` -- expected: all Vitest tests pass
- `pnpm -r build` -- expected: both apps build
- `supabase test db` -- needs Docker; runs in CI

**Manual checks (if no CLI):**
- Thành, as a teacher, extends one learner's access, removes another from a Lớp and resets a third learner's password, then checks on the phones and the audit page.
