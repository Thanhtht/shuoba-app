---
type: epic
title: "Course content in the admin website"
parent: initiative-shuoba-v1
covers: [CAP-3]
okrs: [OKR-1]
invariants: [BR-07, BR-08, BR-09, BR-13, BR-14a]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: [epic-sign-in-accounts-cohorts]
refined: false
risk: medium
---

# Course content in the admin website

## Description

Admins build courses in the admin website: lessons, notes, videos, vocabulary with generated zh-TW audio, quiz questions, preview as learner, hide ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e02-course-content-in-the-admin-website)).

## Outcome

An admin builds a full lesson and previews it as a learner.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | TBD |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-07, BR-08, BR-09, BR-13, BR-14a. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Done when

- An admin builds a full lesson with notes, two videos, vocabulary with zh-TW audio and quiz questions, then previews it.
- The admin website rejects a non-MP4 or oversize video and says why (BR-08).

## Boundaries

- Non-goal: the learner-side lesson screens (epic-learning-in-the-app).
- Touch point: Google Cloud Text-to-Speech; owner: epic-course-content.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Open question: Pinyin only, or also zhuyin (PRD OQ-2) — owner Dũng; needed before this epic.
- Open question: Lesson notes format (PRD OQ-5) — owner Thành and Dũng; needed at refinement.
- Open question: TTS voice, Google or Azure by ear (arch OQ-A) — owner Thành or a teacher.
