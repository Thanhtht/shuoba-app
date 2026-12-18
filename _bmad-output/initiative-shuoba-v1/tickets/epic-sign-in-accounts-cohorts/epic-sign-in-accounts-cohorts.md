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
refined: false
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

## Done when

- An admin creates a cohort and a learner account, and the learner logs in on a phone and sees the enrolled course names.
- A second login on a new phone ends the first phone's session at once (INV-1, AD-5).
- Database tests prove a learner cannot read another course (BR-06) or an expired enrollment (INV-4).
- Test Android and iOS builds of the learner app shell made with Capacitor succeed (AD-13).
- Admin password resets write the audit log that feeds OKR-6.

## Boundaries

- Non-goal: course content, videos and lessons (epic-course-content).
- Non-goal: self sign-up, SMS and self-service password recovery.
- Touch point: Supabase project, Netlify sites and the analytics event list start here; owner: epic-sign-in-accounts-cohorts.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Open question: Client review of the mockups (UX-OQ-5) — owner Thành with Dũng; needed before build starts.
- Open question: Real web address for Zalo links and the install guide (UX-OQ-4) — owner Thành; needed before the first deploy.
