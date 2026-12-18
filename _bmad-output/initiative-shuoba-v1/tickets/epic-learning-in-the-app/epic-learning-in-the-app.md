---
type: epic
title: "Learning in the app"
parent: initiative-shuoba-v1
covers: [CAP-4, CAP-5, CAP-6]
okrs: [OKR-2, OKR-3]
invariants: [BR-06, INV-4, BR-07, INV-2, BR-14, BR-14a, INV-1, INV-3]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: [epic-sign-in-accounts-cohorts, epic-course-content]
refined: false
risk: high
---

# Learning in the app

## Description

Learners open their courses, follow lessons in order, watch watermarked videos, read lesson notes, study word cards with audio and review flip cards ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e03-learning-in-the-app)).

## Outcome

A learner watches a watermarked video and hears a word on a low-cost Android phone.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-2 | Learners who log in and finish their first video within 7 days of getting an account | n/a | 60% | 80% | 95% | Analytics funnel, weekly | TBD |
| OKR-3 | Active learners who study at least once in a week | n/a | 40% | 60% | 80% | Analytics, weekly average over month 1–2 | TBD |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-06, INV-4, BR-07, INV-2, BR-14, BR-14a, INV-1, INV-3. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Done when

- A learner watches a video with the username watermark visible in full screen on Android and iPhone (INV-2).
- A learner hears a word's zh-TW audio on a low-cost Android phone.
- Test Android and iOS Capacitor builds with the video player succeed (AD-13).

## Boundaries

- Non-goal: quizzes and completion (epic-quizzes-progress-monitoring).
- Non-goal: offline video download.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
