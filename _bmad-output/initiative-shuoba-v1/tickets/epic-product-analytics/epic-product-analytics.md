---
type: epic
title: "Product analytics"
parent: initiative-shuoba-v1
covers: [CAP-9]
okrs: [OKR-5]
invariants: [INV-3]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: [epic-quizzes-progress-monitoring]
refined: false
risk: low
---

# Product analytics

## Description

Tracks learner events and shows the funnel, active users and errors in the admin website ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e05-product-analytics)). Also holds the weekly off-site database backup required before real learners (arch spine, Operational envelope).

## Outcome

The admin website shows the funnel login → course → video → quiz → pass with real counts.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-5 | Largest drop between two funnel steps (login → course → video → quiz → pass) | n/a | ≤ 40% | ≤ 25% | ≤ 10% | Analytics funnel, monthly | TBD |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): INV-3. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Done when

- The funnel login → course → video → quiz → pass shows real counts in the admin website.
- Active users and video playback errors show in the admin website.
- A weekly automatic database copy lands outside Supabase.

## Boundaries

- Non-goal: push reminders.
- Touch point: PostHog; owner: epic-product-analytics.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Decision: 2026-12-18 — Event tracking hooks start in epic-sign-in-accounts-cohorts so early weeks are not lost (PRD Epic map E05).
