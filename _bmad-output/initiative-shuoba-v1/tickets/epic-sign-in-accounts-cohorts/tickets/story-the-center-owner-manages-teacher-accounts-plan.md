---
title: "The center owner manages teacher accounts"
type: feature
ticket: 'story-the-center-owner-manages-teacher-accounts'
created: '2026-12-21'
status: done
baseline_revision: 'b93d791d2d82cb51e89d37a546a50797696f2d70'
route: full
route_source: auto
risk: low
review: quick
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-36, E01-REQ-44, OKR-1, BR-01, INV-3

**Problem:** The backend can already create, lock and reset admin accounts (stories 1.1 and 1.4), but the admin website has no screen for it, so the center owner cannot give each teacher an own account.

**Approach:** Add the A11 "Tài khoản quản trị" page (super_admin only) over the existing `admin-create-account`, `set_account_status` and `admin-reset-password` calls, plus the tests that prove the backend rules for admin accounts.

## Boundaries & Constraints

**Always:** BR-01 / AD-19 (only a super_admin creates, locks or resets admin accounts), INV-3 (learners never use the admin site), BR-05 (one-time password shown once). A new teacher must set a personal password at first login (decision 2026-12-18). Screen text comes from `vi.ts`.

**Never:** a screen for creating centers; deleting or anonymizing admin accounts; locking or resetting oneself; changing login or device-limit logic.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-36 | List | super_admin opens A11 | Lists admin accounts of the center with role and status | Empty / load error message |
| E01-REQ-36 | Hidden | signed-in role is admin | Menu item absent; `/admins` redirects away | Backend refuses with FORBIDDEN |
| E01-REQ-36 | Create | super_admin saves full name + username | One-time password dialog shown once; audit `account_created` | USERNAME_TAKEN / USERNAME_INVALID shown on the field |
| E01-REQ-36 | Lock / unlock | super_admin confirms | Sessions end and logins are refused / logins accepted again; audit rows name the super_admin | FORBIDDEN for own account |
| E01-REQ-44 | Reset | super_admin confirms | New one-time password shown once; sessions end; must set new password; audit `password_reset` | FORBIDDEN for a teacher caller |

</frozen-after-approval>

## Code Map

- `supabase/functions/admin-create-account` -- already accepts `role: 'admin'` for a super_admin (no phone); reuse.
- `supabase/functions/admin-reset-password` -- already lets a super_admin reset admins; reuse.
- `supabase/migrations/20261221000008_manage_learners.sql` -- `set_account_status`, audit; reuse. RLS `accounts_select_admin` already lets only a super_admin read admin rows.
- `apps/admin/src/lib/api.ts` -- add `listAdmins`, `createAdmin`.
- `apps/admin/src/{App.tsx,components/Layout.tsx,components/OneTimePasswordDialog.tsx,i18n/vi.ts,test-utils.tsx}` -- route, menu, null phone, texts, fake api.
- `apps/admin/src/pages/LearnerDetailPage.tsx` -- pattern for ConfirmDialog + one-time password.
- `supabase/tests/database/08_manage_learners.test.sql` -- pgTAP fixture style for `09_*`.

## Tasks & Acceptance

**Execution:**
- [x] `apps/admin/src/lib/api.ts`, `test-utils.tsx` -- `listAdmins`, `createAdmin` -- E01-REQ-36
- [x] `apps/admin/src/pages/AdminAccountsPage.tsx`, `components/AdminFormDialog.tsx`, `App.tsx`, `Layout.tsx`, `OneTimePasswordDialog.tsx`, `i18n/vi.ts` -- A11 screen -- E01-REQ-36, E01-REQ-44
- [x] `apps/admin/src/admin-accounts.test.tsx` -- UI tests for the matrix rows
- [x] `supabase/tests/database/09_teacher_accounts.test.sql` -- super_admin locks and unlocks an admin, teacher refused, audit rows -- E01-REQ-36

**Acceptance Criteria:**
- E01-REQ-36: WHERE the role is admin, the system shall hide the menu item and redirect `/admins`.
- E01-REQ-44: WHEN a super_admin resets an admin, the dialog shall show the new password once.

## Implementation Notes

No backend change was needed: stories 1.1 and 1.4 already create, lock and reset admin accounts for a super_admin. This story adds the A11 screen, the matching API calls, UI tests and a pgTAP file (`09`, not runnable here: no Docker). The audit page column "Học viên" is now "Tài khoản" because rows can target teachers. The one-time password dialog hides the phone line when the account has no phone. Self-review only (risk low).

## Plan Change Log

## Review Triage Log

## Verification

**Commands:**
- `pnpm --filter @shuoba/admin test` -- expected: all pass
- `pnpm -r typecheck` -- expected: no errors
