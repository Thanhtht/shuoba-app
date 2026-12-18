---
id: 1
type: story
title: "A teacher enrolls a learner who then logs in and sees the course"
parent: epic-sign-in-accounts-cohorts
covers: [E01-REQ-05, E01-REQ-06, E01-REQ-09, E01-REQ-13, E01-REQ-14, E01-REQ-20, E01-REQ-21, E01-REQ-23, E01-REQ-24, E01-REQ-25, E01-REQ-26, E01-REQ-38, E01-REQ-39, E01-REQ-41]
okrs: [OKR-2]
invariants: [BR-01, BR-02, BR-02a, BR-03, BR-04, BR-05, BR-06, INV-3]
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
after: []
refined: true
hitl: true
risk: high
---

# A teacher enrolls a learner who then logs in and sees the course

## Description

The first end-to-end path of ShuoBa: a teacher signs in to the admin website, creates a named course, a Lớp and a learner, and the learner signs in on a phone, sets a personal password and sees the course name. It lays the repo, backend and both app shells that every later story builds on; Thành opens the Supabase (development project) and Netlify accounts as ShuoBa organizations before the build.

## Requirements

**Setup the build needs**
- **Setup — Workspace:** The repo shall hold `apps/learner`, `apps/admin` and `packages/shared` as one pnpm workspace on the pinned stack (AD-1).
- **Setup — Rebuildable backend:** The repo shall hold every table, policy, SQL function and Edge Function as migrations or code (AD-15).
- **Setup — First center:** WHEN the team runs the center seed script, the system shall create one center and its first super_admin account.
- **Setup — Test sites:** WHEN a pull request opens, Netlify shall publish preview sites of both apps against the development project (AD-16).

**Admin website**
- **E01-REQ-20 — Admin login:** WHEN an admin or super_admin submits username and password, the admin website shall open the Lớp list (A08).
- **E01-REQ-21 — Learners stay out:** IF a learner account signs in to the admin website, THEN the system shall refuse access.
- **E01-REQ-41 — Course shell:** WHEN an admin saves a course name, the system shall create an empty course that cohorts can use.
- **E01-REQ-23 — Create cohort:** WHEN an admin saves a cohort with name, course and end date, the system shall create the cohort in the admin's center.
- **E01-REQ-24 — Create learner account:** WHEN an admin saves full name, username, phone number and cohort, the system shall create the account with an enrollment ending on the cohort end date.
- **E01-REQ-25 — One-time password shown once:** WHEN the system creates a learner account, the admin website shall show the login details and one-time password once for copying.
- **E01-REQ-26 — Invalid username:** IF a username breaks BR-02a, THEN the admin website shall refuse the save with a field error.
- **E01-REQ-26 — Taken login name:** IF a username or phone number already exists in any letter case, THEN the admin website shall refuse the save with a field error.
- **E01-REQ-38 — Center separation:** The system shall return only records of the signed-in account's center.

**Learner app**
- **E01-REQ-05 — Login by username:** WHEN a learner submits a username with the matching password, the `auth-login` function shall sign the learner in.
- **E01-REQ-05 — Login by phone:** WHEN a learner submits a phone number in local or international form with the matching password, the `auth-login` function shall sign the learner in.
- **E01-REQ-06 — One failure message:** IF the identifier or password is wrong, THEN the learner app shall show "Sai tên đăng nhập hoặc mật khẩu".
- **E01-REQ-09 — Set personal password:** WHILE an account has a one-time password, the learner app shall show only S02.
- **E01-REQ-09 — Password rules:** IF a new password is shorter than 6 characters or equals the one-time password, THEN the system shall refuse it.
- **E01-REQ-13 — Enrolled course names:** WHEN a learner signs in, the learner app shall show each active enrollment's course name, Lớp and access end date.
- **E01-REQ-14 — No enrollment:** IF a learner has no enrollment, THEN the learner app shall show "Bạn chưa có khoá học nào. Hãy liên hệ giáo viên."
- **BR-06 — Other courses hidden:** IF a learner requests a course without an active enrollment, THEN the database shall return no rows.
- **E01-REQ-39 (OKR-2) — Login event:** WHEN a learner signs in, the learner app shall send `login_succeeded` through `track()` with the account id only.

## Invariants & Boundaries

- Binding invariants: `BR-01` (admin-only accounts), `BR-02` (unique login names), `BR-02a` (permanent username), `BR-03` (password strength), `BR-04` (set a personal password), `BR-05` (hidden passwords), `BR-06` (course access), `INV-3` (learners only in the learner app).
- Must not build here: one-device rule and lockout (story 3), install guide (story 2), access-date changes and resets (story 4), teacher accounts screen (story 5).
- Every new table has row-level security on and carries `center_id` (AD-2, AD-17); every screen text comes from the `vi` message file.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-24 | Teacher creates "Nguyễn Thị Lan", `lan.nguyen`, `0912345678`, Lớp K1 | Account exists, phone stored `+84912345678`, enrollment ends on K1 end date, one-time password shown once | Admin website + database test |
| E01-REQ-26 | Username `Lan.Nguyen` when `lan.nguyen` exists; username `lan nguyen`; phone already used | Each save refused with a field error | Automated test |
| E01-REQ-05 | Learner logs in with `0912345678` and the one-time password | S02 set-password screen opens | Browser test on a phone |
| E01-REQ-09 | New password `12345`; new password equal to the one-time password | Both refused | Automated test |
| E01-REQ-13 | After setting a password | Course name, Lớp K1 and end date show | Browser test |
| E01-REQ-06 | Wrong password; unknown username | Same message for both | Automated test |
| E01-REQ-21 | Learner account on the admin website | Access refused | Automated test |
| BR-06, E01-REQ-38 | Learner queries a course of another Lớp; admin of center B queries center A | No rows | Database test (`supabase test db`) |
| BR-05 | Admin reads the accounts table | No password or hash visible | Database test |
| E01-REQ-39 | Successful learner login | One `login_succeeded` event with account id, no name or phone | Analytics debug view |

Verify: On the preview sites, Thành creates a Lớp and a learner as a teacher, logs in on his phone with the learner's phone number and one-time password, sets a new password, and sees the course name.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-1, AD-2, AD-3, AD-4, AD-6, AD-12, AD-14, AD-15, AD-16, AD-17), sections Consistency conventions, Stack, Structural seed and operations
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #state-patterns, #key-flows
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-login.png, S1-switch.png, Admin-cohort.png, Admin-form.png

## Notes

- Decision: 2026-12-18 — Table columns and the `auth-login` / `admin-create-account` payloads follow the E01 arch-epic (Winston, PR #9).
- Decision: 2026-12-18 — S02, A08 and the course-name form are built from EXPERIENCE.md without mockups (ux-system Artifacts and handoffs).
- High risk because every later story builds on this schema and login; extra check: the database tests above run in CI on every pull request.
