---
title: 'A teacher enrolls a learner who then logs in and sees the course'
type: feature
ticket: 'story-a-teacher-enrolls-a-learner-who-logs-in'
created: '2026-12-18'
status: draft
baseline_revision: '72942384d214a771ef93b9263be72d8ba5949044'
route: full
route_source: auto
risk: high
review: ''
review_source: ''
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-login.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-switch.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-cohort.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-05, E01-REQ-06, E01-REQ-09, E01-REQ-13, E01-REQ-14, E01-REQ-20, E01-REQ-21, E01-REQ-23, E01-REQ-24, E01-REQ-25, E01-REQ-26, E01-REQ-38, E01-REQ-39, E01-REQ-41, OKR-2, BR-01, BR-02, BR-02a, BR-03, BR-04, BR-05, BR-06, INV-3

**Problem:** The repo is greenfield: no workspace, backend, learner app or admin website exist, so no teacher can enroll a learner and no learner can sign in.

**Approach:** Build the thinnest end-to-end path first (tracer): workspace and database migrations, then the three Edge Functions this story needs, then the admin website screens, then the learner app screens, with database and unit tests in CI.

## Boundaries & Constraints

**Always:** BR-01 (accounts only created by admins), BR-02 and BR-02a (unique, lower-case, permanent usernames), BR-03 (password 6+ chars, not the one-time one), BR-04 (personal password before anything else), BR-05 (no password or hash readable), BR-06 (no rows for a course without active enrollment), INV-3 (learners cannot use the admin website). Every table has row-level security and `center_id`; all screen text comes from the `vi` message file; stack versions follow the arch spine Stack table.

**Never:** one-device rule, lockout, forgot-password text, S10 account screen (story 1.3); install guide and Capacitor builds (1.2); learner list, access-date changes, resets, locks, anonymization, audit triggers (1.4); teacher accounts screen (1.5). No secrets in the repo or in `VITE_*` variables except the public Supabase URL and anon key.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-24 | Create learner | "Nguyễn Thị Lan", `lan.nguyen`, `0912345678`, Lớp K1 | Account created, phone stored `+84912345678`, enrollment ends on K1 end date, one-time password shown once | No error expected |
| E01-REQ-26 | Bad or taken names | `Lan.Nguyen` when `lan.nguyen` exists; `lan nguyen`; used phone | Save refused | Field error (`USERNAME_TAKEN`, `USERNAME_INVALID`, `PHONE_TAKEN`) |
| E01-REQ-05 | First login | `0912345678` + one-time password | Signed in, S02 only | No error expected |
| E01-REQ-09 | Weak new password | `12345`; same as one-time password | Refused | `PASSWORD_TOO_SHORT`, `PASSWORD_SAME_AS_OLD` |
| E01-REQ-13 | After S02 | Enrollment active | Course name, Lớp K1, end date shown | No error expected |
| E01-REQ-14 | No enrollment | Learner without enrollment | "Bạn chưa có khoá học nào. Hãy liên hệ giáo viên." | No error expected |
| E01-REQ-06 | Wrong login | Wrong password; unknown username | Same message "Sai tên đăng nhập hoặc mật khẩu" | `INVALID_CREDENTIALS` |
| E01-REQ-21 | Learner on admin site | Learner credentials, `app: "admin"` | Access refused | `WRONG_APP` |
| BR-06, E01-REQ-38 | Cross access | Learner reads other Lớp's course; admin of center B reads center A | No rows | RLS returns empty |
| BR-05 | Read accounts as admin | Any admin query | No password or hash column | Not exposed |
| E01-REQ-39 | Learner login event | Successful learner login | One `login_succeeded` with account id only | No error expected |

</frozen-after-approval>

## Code Map

- Greenfield (checked 2026-12-18): only `_bmad-output/`, `docs/`, `_bmad/`, `CLAUDE.md`, `README.md` exist. Create per arch spine Directory scaffold: `apps/learner`, `apps/admin`, `packages/shared`, `supabase/{migrations,functions,tests}`, `docs/operations.md`.
- Arch-epic gives table columns, migration order (1–6 plus seed script), function payloads and error codes; do not re-design them.
- UX: S01 login mockup `mockups/S1-login.png`, `Admin-cohort.png`, `Admin-form.png`; S02, A08, course-name form have no mockup, build from EXPERIENCE.md.
- Environment: no Docker and no Supabase CLI in the cloud container, and the Supabase and Netlify hosts are not reachable from it.

## Tasks & Acceptance

**Execution:**
- [ ] `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.github/workflows/ci.yml` -- workspace and CI (lint, unit tests, database tests) -- Setup Workspace
- [ ] `supabase/migrations/*.sql`, `supabase/seed/` -- migrations 1–6 limited to what story 1 uses, plus center seed script -- Setup Rebuildable backend, Setup First center
- [ ] `supabase/tests/*.sql` -- pgTAP tests for BR-06, E01-REQ-38, BR-05, trigger course match -- Verification table
- [ ] `packages/shared/src/{validation,errors,analytics/events}.ts` + Vitest -- username, phone, password rules, error codes, `login_succeeded`, `track()` -- E01-REQ-26, E01-REQ-09, E01-REQ-39
- [ ] `supabase/functions/{auth-login,account-set-password,admin-create-account}` -- the three functions of story 1 -- E01-REQ-05, 06, 09, 24, 25, 26, 21
- [ ] `apps/admin/` -- login (A-login), Lớp list A08, course-name form, cohort form, learner form with one-time password dialog, `vi` messages -- E01-REQ-20, 23, 24, 25, 41
- [ ] `apps/learner/` -- S01 login, S02 set password, S03 course list with no-enrollment state, `vi` messages, PWA shell -- E01-REQ-05, 09, 13, 14, 39
- [ ] `apps/*/e2e/` -- Playwright test for the Verify path -- Verification table
- [ ] `docs/operations.md`, `netlify.toml` per app -- dashboard-only settings and preview sites (needs Thành's Netlify team) -- Setup Test sites

**Acceptance Criteria:**
- Setup — Rebuildable backend: WHEN `supabase db reset` runs on an empty project, the system shall hold every table, policy and function from the repo alone.
- Setup — Test sites: WHEN a pull request opens, Netlify shall publish preview sites of both apps against the development project.
- E01-REQ-38: WHEN a database test signs in as an admin of center B, the system shall return no rows of center A.

## Implementation Notes

## Plan Change Log

## Review Triage Log

## Design Notes

- Internal email for Supabase Auth: `<account_id>@login.shuoba.invalid`; `auth-login` looks up the account by username or normalized phone, then signs in with it (AD-4).
- Vietnam-time end of day: `can_access_course()` compares `(now() at time zone 'Asia/Ho_Chi_Minh')::date <= access_end_date`.
- `track()` in story 1 may be a no-op wrapper that logs in development; PostHog wiring belongs to epic E05, the event list starts here.

## Verification

**Commands:**
- `pnpm -r test` -- expected: all Vitest tests pass
- `supabase test db` -- expected: all pgTAP tests pass (needs Docker; runs in CI)
- `pnpm --filter admin --filter learner exec playwright test` -- expected: Verify path passes against a running stack

**Manual checks (if no CLI):**
- On the Netlify preview sites, Thành creates a Lớp and a learner as a teacher, logs in on a phone with the learner's phone number and one-time password, sets a new password, and sees the course name.

## Open Questions

1. **Mockup review (UX-OQ-5):** The epic says Dũng's review of the mockups is needed before build starts, and it is still open. Options: (a) build now and change screens later if Dũng asks, (b) wait for Dũng. Recommend (a): login and admin forms are easy to restyle, the database and login logic do not depend on it.
2. **Where this can be tested:** The cloud container has no Docker, so `supabase test db` and a local Supabase cannot run here, and the shuoba-dev project is not reachable from it. Options: (a) I write all code and tests now, run unit tests and plain-Postgres checks here, and the database tests plus the end-to-end run happen in GitHub Actions and on Thành's Supabase/Netlify; (b) first allow the Supabase address in this environment so I can test against shuoba-dev. Recommend (a) plus (b) if Thành is happy to share the project keys later through the secure settings page, never in chat.
3. **PR size:** This story is large. Options: (a) one pull request per layer in the plan's task order (backend first, then admin site, then learner app), each reviewed by Thành in plain words; (b) one big pull request at the end. Recommend (a).
