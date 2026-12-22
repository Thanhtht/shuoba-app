---
type: epic
title: "Sign-in, accounts and cohorts"
parent: initiative-shuoba-v1
covers: [CAP-1, CAP-2]
okrs: [OKR-1, OKR-2, OKR-6]
invariants: [BR-01, BR-02, BR-02a, INV-1, BR-03, BR-04, BR-05, BR-06, INV-4, BR-13, INV-3]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: []
refined: true
risk: high
---

# Sign-in, accounts and cohorts

## Description

Delivers the learner app shell (PWA, install guide) and the admin website shell with login and account management, per the [PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e01-sign-in-accounts-and-cohorts). Every later epic needs its login, accounts and enrollments.

## Outcome

An admin enrolls a learner in a cohort, and the learner logs in on a phone with username or phone number, sets a personal password and sees the enrolled course names.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | TBD |
| OKR-2 | Learners who log in and finish their first video within 7 days of getting an account | n/a | 60% | 80% | 95% | Analytics funnel, weekly | TBD |
| OKR-6 | Learners who need an admin password reset in a month | n/a | ≤ 15% | ≤ 5% | ≤ 2% | Admin reset log, monthly | TBD |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-01, BR-02, BR-02a, INV-1, BR-03, BR-04, BR-05, BR-06, INV-4, BR-13, INV-3. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Requirements

Derived from the [PRD](../../prd-shuoba-v1/prd-shuoba-v1.md) (CAP-1, CAP-2, UJ-1, UJ-4, UJ-6), the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md) (AD-4, AD-5, AD-6, AD-14, AD-17, AD-18, Audit) and [EXPERIENCE.md](../../ux-system-shuoba-v1/EXPERIENCE.md) (Key flows, State patterns).

**Getting the app**
- **E01-REQ-01 — Open in browser:** WHEN the learner app opens inside Zalo or another in-app browser, the learner app shall show S14 with steps to open Chrome or Safari.
- **E01-REQ-02 — Install guide first:** WHEN the learner app opens in a browser where it is not installed, the learner app shall show S11 before login with a skip link.
- **E01-REQ-03 — Android install:** WHERE the browser offers an install prompt, S11 shall show one "Cài ứng dụng" button that opens that prompt.
- **E01-REQ-04 — iPhone install:** WHERE the browser offers no install prompt, S11 shall show the illustrated manual install steps for that phone.

**Learner sign-in**
- **E01-REQ-05 — Login by username or phone:** WHEN a learner submits a username or phone number with the matching password, the system shall sign the learner in.
- **E01-REQ-06 — One failure message:** IF the identifier or password is wrong, THEN the system shall show "Sai tên đăng nhập hoặc mật khẩu" without saying which part failed.
- **E01-REQ-07 — Temporary lockout:** IF an identifier has 10 failed logins within 15 minutes, THEN the system shall refuse that identifier for 15 minutes and show the wait time.
- **E01-REQ-08 — Forgot password:** WHEN a learner taps "Quên mật khẩu?", the learner app shall show "Hãy liên hệ giáo viên để được cấp lại mật khẩu."
- **E01-REQ-09 — Set personal password:** WHILE an account has a new or reset password, the learner app shall show only S02 (BR-03, BR-04).
- **E01-REQ-10 — One active device:** WHEN a learner logs in, the system shall end the account's oldest sessions above its device limit (INV-1).
- **E01-REQ-11 — Session ended:** IF a learner's session has ended, THEN the system shall refuse its data requests at once.
- **E01-REQ-42 — Session ended message:** IF the system refuses an ended session, THEN the learner app shall return to S01 with the "điện thoại khác" message.
- **E01-REQ-12 — Learner session length:** The system shall keep a learner session until logout, a newer login above the device limit, a password reset or an account lock.

**Learner sees courses and account**
- **E01-REQ-13 — Enrolled course names:** WHEN a learner signs in, the learner app shall show each enrollment's course name, cohort and access end date (S03, S04 header).
- **E01-REQ-14 — No enrollment:** IF a learner has no enrollment, THEN the learner app shall show "Bạn chưa có khoá học nào. Hãy liên hệ giáo viên."
- **E01-REQ-15 — Expired enrollment:** IF an enrollment's access end date has passed, THEN the learner app shall show that course greyed with "Hết hạn" and closed (INV-4).
- **E01-REQ-16 — Access ending soon:** WHILE an access end date is 7 days away or less, the learner app shall show the expiry reminder bar on that course.
- **E01-REQ-17 — Account screen:** The learner app shall show S10 with full name, username, phone number, change password, install guide and log out.
- **E01-REQ-18 — Change phone number:** WHEN a learner saves a new valid, unused phone number, the system shall replace the old login phone with it.
- **E01-REQ-19 — Phone taken:** IF the new phone number belongs to another account, THEN the system shall refuse the change and say the number is in use.

**Admin website**
- **E01-REQ-20 — Admin login:** WHEN an admin or super_admin submits username and password, the admin website shall sign them in and open the Lớp list (A08).
- **E01-REQ-21 — Learners stay out:** IF a learner account signs in to the admin website, THEN the system shall refuse access (INV-3).
- **E01-REQ-22 — Admin idle limit:** IF an admin session has not been refreshed for 7 days, THEN the system shall end it and show "Phiên đăng nhập đã hết hạn."
- **E01-REQ-41 — Course shell:** WHEN an admin saves a course name, the system shall create an empty course that cohorts can use.
- **E01-REQ-23 — Create cohort:** WHEN an admin saves a cohort with name, course and end date, the system shall create the cohort in the admin's center.
- **E01-REQ-24 — Create learner account:** WHEN an admin saves full name, username, phone number and cohort, the system shall create the account with an enrollment ending on the cohort end date.
- **E01-REQ-25 — One-time password shown once:** WHEN the system creates or resets a learner account, the admin website shall show the one-time password and login details once for copying.
- **E01-REQ-26 — Invalid or taken login names:** IF a username or phone number breaks BR-02 or BR-02a or is taken, THEN the admin website shall refuse the save with a field error.
- **E01-REQ-27 — Enroll existing learner:** WHEN an admin adds an existing learner to another cohort, the system shall create a second enrollment ending on that cohort's end date.
- **E01-REQ-28 — Learner list:** The admin website shall list the center's learners with search by name, username or phone and filters by cohort and status (A05).
- **E01-REQ-29 — Learner detail:** The admin website shall show a learner's enrollments with access end dates, device limit and account status (A07).
- **E01-REQ-30 — Change access end date:** WHEN an admin confirms a new access end date for one enrollment, the system shall apply it at once.
- **E01-REQ-31 — Remove enrollment:** WHEN an admin confirms removing an enrollment, the system shall block that course for the learner at once (BR-06).
- **E01-REQ-32 — Reset password:** WHEN an admin confirms a password reset, the system shall issue a new one-time password and end the learner's sessions.
- **E01-REQ-33 — Change device limit:** WHEN an admin confirms a new device limit for a learner account, the system shall apply it from the next login.
- **E01-REQ-34 — Close instead of delete:** WHEN an admin confirms hiding a cohort or locking an account, the system shall keep its records and stop its use (BR-13).
- **E01-REQ-35 — Anonymize on request:** WHEN an admin confirms an account deletion, the system shall erase name, phone and login and keep learning records under an anonymous label (AD-18).
- **E01-REQ-36 — Teacher accounts:** WHERE the signed-in role is super_admin, the admin website shall let the user create, lock and unlock admin accounts of the center (A11).
- **E01-REQ-44 — Reset teacher password:** WHEN a super_admin confirms a password reset for an admin account, the system shall issue a new one-time password shown once.
- **E01-REQ-45 — Lock ends sessions:** WHEN an admin confirms locking a learner account, the system shall end its sessions at once.
- **E01-REQ-46 — Locked message:** IF a locked account's session is refused or it signs in, THEN the learner app shall show "Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên."
- **E01-REQ-37 — Audit log:** WHEN an admin creates an account, resets a password, or changes a device limit, access date or status, the system shall log the admin and action.
- **E01-REQ-38 — Center separation:** The system shall show and change only records of the signed-in account's center (AD-17).

**Measurement**
- **E01-REQ-39 (OKR-2) — Login event:** WHEN a learner signs in, the learner app shall send `login_succeeded` through `track()` with the account id only (AD-12).
- **E01-REQ-43 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark each BRD required function it delivers as passed or failed.
- **E01-REQ-40 (OKR-6) — Reset count:** The admin reset audit rows shall let anyone count learners reset per month.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | Teacher creates course, Lớp and learner; learner logs in, sets password, sees course name | E01-REQ-05, 06, 09, 13, 14, 20, 21, 23, 24, 25, 26, 38, 39, 41 | BR-01, BR-02, BR-02a, BR-03, BR-04, BR-05, BR-06, INV-3 | OKR-2 |
| **2** | Learner installs the app from a Zalo link; Capacitor test builds | E01-REQ-01, 02, 03, 04 | INV-3 | OKR-2 |
| **3** | One phone at a time, lockout, learner account screen and phone change | E01-REQ-07, 08, 10, 11, 42, 12, 17, 18, 19, 22 | INV-1, BR-02, BR-03 | OKR-6 |
| **4** | Teacher manages learners, access dates, resets, locks, anonymization, audit log | E01-REQ-15, 16, 27–35, 37, 40, 43, 45, 46 | BR-05, BR-06, INV-4, BR-13 | OKR-1, OKR-6 |
| **5** | Super admin manages teacher accounts | E01-REQ-36, 44 | BR-01, INV-3 | OKR-1 |

## Done when

- An admin creates a cohort and a learner account, and the learner logs in on a phone and sees the enrolled course names.
- A second login on a new phone ends the first phone's session at once (INV-1, AD-5).
- Database tests prove a learner cannot read another course (BR-06) or an expired enrollment (INV-4).
- Test Android and iOS builds of the learner app shell made with Capacitor succeed (AD-13).
- Admin password resets write the audit log that feeds OKR-6.

## Boundaries

- Non-goal: course content, videos and lessons beyond a named empty course (epic-course-content).
- Non-goal: self sign-up, SMS and self-service password recovery.
- Touch point: Supabase project, Netlify sites and the analytics event list start here; owner: epic-sign-in-accounts-cohorts.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Decision: 2026-12-18 — Account lock ends a learner's sessions at once with its own message, and a super_admin resets admin passwords like learner resets (Thành, during the E01 arch-epic with Winston).
- Decision: 2026-12-18 — This epic lets admins create a course with a name only so cohorts can exist; epic-course-content adds lessons and content (Thành).
- Decision: 2026-12-18 — Thành chose an `arch-epic` for this epic with Winston in a separate thread before build (tables, `auth-login` and account Edge Function payloads); no `ux-epic` needed because the ux-system covers these screens.
- Decision: 2026-12-22 — UX-OQ-5 closed: Dũng reviewed the mockups (reported by Thành; no change request was passed on).
- Open question: Real web address for Zalo links and the install guide (UX-OQ-4) — owner Thành; needed before the first deploy.
