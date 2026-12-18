---
id: 5
type: story
title: "The center owner manages teacher accounts"
parent: epic-sign-in-accounts-cohorts
covers: [E01-REQ-36, E01-REQ-44]
okrs: [OKR-1]
invariants: [BR-01, INV-3]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
after: [1]
refined: true
hitl: false
risk: low
---

# The center owner manages teacher accounts

## Description

The center owner (super_admin) gives each teacher an own admin account and can lock it when the teacher leaves, so every admin action is traceable to a person.

## Requirements

- **E01-REQ-36 — Admin accounts list:** WHERE the signed-in role is super_admin, the admin website shall show "Tài khoản quản trị" (A11) listing the center's admin accounts.
- **E01-REQ-36 — Hidden from teachers:** WHERE the signed-in role is admin, the admin website shall hide "Tài khoản quản trị".
- **E01-REQ-36 — Refused for teachers:** IF an admin account calls an admin-account action, THEN the system shall refuse it.
- **E01-REQ-36 — Create teacher:** WHEN a super_admin saves full name and username, the system shall create an admin account and show its one-time password once.
- **E01-REQ-36 — Lock teacher:** WHEN a super_admin confirms locking an admin account, the system shall end its sessions and refuse its logins.
- **E01-REQ-36 — Unlock teacher:** WHEN a super_admin confirms unlocking an admin account, the system shall accept its logins again.
- **E01-REQ-44 — Reset teacher password:** WHEN a super_admin confirms a password reset for an admin account, the system shall issue a new one-time password shown once.
- **E01-REQ-44 — Reset ends sessions:** WHEN the system resets an admin password, the system shall end that admin's sessions.
- **E01-REQ-36 — Logged:** WHEN a super_admin creates, locks, unlocks or resets an admin account, the system shall write an audit log row naming the super_admin.

## Invariants & Boundaries

- Binding invariants: `BR-01` (admin-only accounts), `INV-3` (learners only in the learner app).
- Admin accounts have no phone login and no device limit (AD-5).
- Must not build here: a screen for creating centers (later; the seed script from story 1 does it).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-36 | super_admin creates teacher `co.ha` | One-time password shown once; `co.ha` logs in and must set a password | Automated test |
| E01-REQ-36 | super_admin locks `co.ha` | `co.ha` is sent to login and cannot sign in | Automated test |
| E01-REQ-44 | super_admin resets `co.ha`'s password | New one-time password shown once; `co.ha` must log in with it and set a new one | Automated test |
| E01-REQ-36 | `co.ha` (admin) opens the admin website; calls the create-admin action directly | Menu item absent; action refused | Automated test |

Verify: Thành, as super_admin, creates a teacher account, logs in with it in another browser, then locks it and sees that browser sent back to login.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Design paradigm and boundaries (Roles, Audit)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #state-patterns
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png, Admin-form.png

## Notes

- Decision: 2026-12-18 — A new teacher account also must set a personal password at first login, like learners (BR-04 applied to admins).
