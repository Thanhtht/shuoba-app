---
id: 4
type: story
title: "A teacher manages learners and their access dates"
parent: epic-sign-in-accounts-cohorts
covers: [E01-REQ-15, E01-REQ-16, E01-REQ-27, E01-REQ-28, E01-REQ-29, E01-REQ-30, E01-REQ-31, E01-REQ-32, E01-REQ-33, E01-REQ-34, E01-REQ-35, E01-REQ-37, E01-REQ-40, E01-REQ-43, E01-REQ-45, E01-REQ-46]
okrs: [OKR-1, OKR-6]
invariants: [BR-05, BR-06, INV-4, BR-13]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-switch.png
after: [1]
refined: true
hitl: false
risk: medium
---

# A teacher manages learners and their access dates

## Description

Teachers run their learners from the admin website without help: find a learner, add them to another Lớp, extend or end access, reset a password, change the device limit, lock or anonymize an account, with every change logged by name. Learners see in the app when a course has expired or ends soon.

## Requirements

**Find and enroll**
- **E01-REQ-28 — Learner list:** The admin website shall list the center's learners on A05 with full name, username, phone, Lớp and status.
- **E01-REQ-28 — Search and filter:** WHEN a teacher types in the search strip or picks a Lớp or status filter, A05 shall show only matching learners.
- **E01-REQ-29 — Learner detail:** The admin website shall show on A07 each enrollment with course, Lớp and access end date, plus device limit and account status.
- **E01-REQ-27 — Enroll existing learner:** WHEN a teacher adds an existing learner to another Lớp, the system shall create an enrollment ending on that Lớp's end date.

**Access dates (INV-4)**
- **E01-REQ-30 — Change access end date:** WHEN a teacher confirms a new access end date for one enrollment, the system shall apply it at once.
- **E01-REQ-31 — Remove enrollment:** WHEN a teacher confirms removing an enrollment, the system shall block that course for the learner at once.
- **E01-REQ-15 — Expired course:** IF an enrollment's access end date has passed in Vietnam time, THEN the learner app shall show that course greyed with "Hết hạn".
- **E01-REQ-15 — Expired course closed:** IF a learner opens an expired course, THEN the learner app shall show "Khoá học đã hết hạn ngày {date}. Hãy liên hệ giáo viên để gia hạn."
- **E01-REQ-16 — Access ending soon:** WHILE an access end date is 7 days away or less, the learner app shall show the yellow reminder bar "Khoá học hết hạn ngày {date}…".

**Account actions**
- **E01-REQ-32 — Reset password:** WHEN a teacher confirms "Cấp lại mật khẩu", the system shall issue a new one-time password shown once.
- **E01-REQ-32 — Reset ends sessions:** WHEN the system resets a password, the system shall end every session of that learner.
- **E01-REQ-33 — Change device limit:** WHEN a teacher confirms a new device limit, the system shall apply it from the learner's next login.
- **E01-REQ-34 — Lock account:** WHEN a teacher confirms locking a learner account, the system shall refuse its logins and keep its records.
- **E01-REQ-45 — Lock ends sessions:** WHEN a teacher confirms locking a learner account, the system shall end its sessions at once.
- **E01-REQ-46 — Locked message:** IF a locked account's session is refused or it signs in, THEN the learner app shall show "Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên."
- **E01-REQ-34 — Hide Lớp:** WHEN a teacher confirms hiding a Lớp, the system shall remove it from the default Lớp list and keep its records.
- **E01-REQ-34 — No delete:** IF a course, Lớp or learner has learning records, THEN the system shall refuse to delete it (BR-13).
- **E01-REQ-35 — Anonymize on request:** WHEN a teacher confirms an account deletion, the system shall erase name, phone, login and password and keep learning records under an anonymous label.
- **Confirmation:** WHEN a teacher starts any action above except search or enroll, the admin website shall ask for confirmation naming the consequence.

**Records and measurement**
- **E01-REQ-37 — Audit log:** WHEN a teacher creates an account, resets a password, or changes a device limit, access date or status, the system shall log the teacher and action.
- **E01-REQ-40 (OKR-6) — Reset count:** The audit log shall let a database query count learners reset per calendar month.
- **E01-REQ-43 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark each BRD required function it delivers as passed or failed.

## Invariants & Boundaries

- Binding invariants: `BR-05` (hidden passwords), `BR-06` (course access), `INV-4` (access end date), `BR-13` (no hard delete).
- One SQL helper `can_access_course` decides access everywhere (AD-6); access ends at the end of the access end date, UTC+7.
- Must not build here: progress columns and Excel export on the Lớp overview (epic-quizzes-progress-monitoring); in-app delete button (store work).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-30 | Teacher extends Lan's K1 access to next month | Lan's app shows the new date | Automated test |
| E01-REQ-31 | Teacher removes Minh from K1 | Minh's next request for K1 returns nothing | Database test |
| E01-REQ-15 | Access end date was yesterday (UTC+7); today 00:01 UTC+7 | Course greyed "Hết hạn"; content refused | Database test with fixed date |
| E01-REQ-16 | Access ends in 7 days; in 8 days | Bar shows; bar does not show | Automated test |
| E01-REQ-32 | Teacher resets Lan's password | New one-time password shown once; Lan's phone returns to S01; next login asks for a new password | Automated test |
| E01-REQ-34, 45, 46 | Teacher locks Lan while she studies; tries to delete a Lớp with learners | Lan's phone shows the locked message at once and she cannot log in; delete refused, hide offered | Automated test |
| E01-REQ-35 | Teacher anonymizes Minh | Name, phone, login gone; his enrollment and records remain under an anonymous label | Database test |
| E01-REQ-37, E01-REQ-40 | Three resets this month | Audit log holds three rows naming the teacher; the monthly count query returns 3 | Database test |

Verify: Thành, as a teacher, extends one learner's access, removes another from a Lớp and resets a third learner's password, then checks on the phones that each learner sees the right result and that the audit log lists all three actions with his name.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-6, AD-10, AD-18), section Design paradigm and boundaries (Audit)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #state-patterns, #component-patterns, #key-flows (Cô Hà runs a Lớp)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png, Admin-form.png, S1-switch.png

## Notes

- Decision: 2026-12-18 — A07 learner detail is built from EXPERIENCE.md without a mockup (ux-system Artifacts and handoffs).
