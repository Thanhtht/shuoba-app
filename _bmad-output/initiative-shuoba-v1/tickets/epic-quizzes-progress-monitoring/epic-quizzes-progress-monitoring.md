---
type: epic
title: "Quizzes, progress and monitoring"
parent: initiative-shuoba-v1
covers: [CAP-6, CAP-7, CAP-8]
okrs: [OKR-1, OKR-4, OKR-5]
invariants: [BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: [epic-learning-in-the-app]
refined: false
risk: medium
---

# Quizzes, progress and monitoring

## Description

Learners take quizzes; passing at 80% completes the lesson and opens the next. Admins follow cohorts, learner detail and export to Excel ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e04-quizzes-progress-and-monitoring)).

## Outcome

A learner passes a quiz, lesson 2 opens, and the admin sees it in the cohort overview.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | TBD |
| OKR-4 | Learners who complete at least 3 lessons in their first month | n/a | 40% | 65% | 85% | Progress records, end of month 1 | TBD |
| OKR-5 | Largest drop between two funnel steps (login → course → video → quiz → pass) | n/a | ≤ 40% | ≤ 25% | ≤ 10% | Analytics funnel, monthly | TBD |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Done when

- A learner passes a quiz at 80% or more, the next lesson opens, and the cohort overview shows it.
- Database tests prove a learner cannot read correct answers before submission (BR-09).
- The admin exports a cohort's progress to Excel.

## Boundaries

- Non-goal: leaderboard and certificates.
- Non-goal: "Đã học xong" for lessons without a quiz, the completion record, the unlock rule and course progress; epic-learning-in-the-app builds them and this epic reuses them (Thành, 2026-12-23).

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
