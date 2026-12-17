---
title: "ShuoBa v1 — System UX Design"
template: ux-system
label: "System UX Design"
version: 1.0.0
status: draft
created: "2026-12-17"
updated: "2026-12-17"
companions: [DESIGN.md, EXPERIENCE.md]
view: offer
sources:
  - docs/client-input/shuoba-brd-v1.md
  - docs/client-input/shuoba-logo.png
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
---


# ShuoBa v1 — System UX Design

## Table of Contents

## Design brief and foundation
Contracts: [DESIGN.md](DESIGN.md) (visual tokens) and [EXPERIENCE.md](EXPERIENCE.md) (navigation, behavior, states, flows). These two files win over any mockup or import.

Sources: [PRD](../prd-shuoba-v1/prd-shuoba-v1.md), [architecture spine](../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md), [client BRD](../../../docs/client-input/shuoba-brd-v1.md), [logo](../../../docs/client-input/shuoba-logo.png). No trigger map or brand kit exists; this system creates the first brand layer, built on the logo (deep red, yellow, white).

| Surface | Form factor | Users | Design posture |
|---|---|---|---|
| **Learner app** (`apps/learner`) | PWA on phones, portrait 360–430 px; later wrapped for app stores (AD-13) | Learners: factory workers of many ages, often on low-cost Android phones | Own brand layer from the logo. Feel: **friendly** (Thành, 2026-12-17) |
| **Admin website** (`apps/admin`) | Web app on computers | Teachers (admin), center owner (super_admin) | Follows the layout style of the "Web administrativa (CMS) 2024" Figma community file by Hector Corona (CC BY 4.0), [reference image](imports/admin-reference-rium-cms-2024.png): left sidebar with grouped navigation, light grey canvas, white content cards, data tables with status pills, one solid primary button (Thành, 2026-12-17) |

Settled foundations (Thành, 2026-12-17):
- **Light mode only** in v1. Dark mode is deferred.
- **Legibility floor, no formal standard:** the BRD rules (text at least 16 px, touch targets at least 44 px, at most 3 taps from home to a video) plus large, clear Chinese characters and text contrast high enough to read outdoors. No formal WCAG conformance target.
- **Styled mockups first:** visual options are shown as colored HTML mockups, not grey wireframes.
- **Client wireframe not used:** the wireframe linked in the BRD is not available and is not an input. Screen ids S01–S11 and A01–A07 from the BRD stay as names.
- **Vietnamese UI only,** with all screen text in one message file so later languages need no redesign (arch-spine consistency conventions).
- **External tools:** no Figma work planned; mockups are self-contained HTML files.

## Visual identity and tokens
<!-- open -->
<!-- Summarize settled brand posture, color roles (light/dark if needed), typography ramp, radius, elevation, and spacing choices captured in `DESIGN.md`. Confirm color theme or design direction picks made with creative tools, `design-direction`, or imports. -->

## Information architecture
<!-- open -->
<!-- Record top-level surfaces, navigation chrome, route hierarchy, modal stacking limits, and responsive breakpoints in `EXPERIENCE.md#information-architecture`. Every stated system need must map to a surface. -->

## Component and state patterns
<!-- open -->
<!-- Capture shared component anatomy/tokens (`DESIGN.md#components`), behavioral component rules (`EXPERIENCE.md#component-patterns`), and global empty, loading, error, offline, focus, and permission states (`EXPERIENCE.md#state-patterns`). -->

## Interaction and accessibility
<!-- open -->
<!-- Lock shared interaction primitives, banned anti-patterns, voice/microcopy posture, and baseline legibility — adding formal accessibility rules (`EXPERIENCE.md#accessibility-floor` — WCAG targets, ARIA traversal, reduced motion) only when opted in or required by stakes. -->

## Key system flows
<!-- open -->
<!-- Named-protagonist journeys (`EXPERIENCE.md#key-flows`) covering cross-epic navigation and primary end-to-end loops with numbered steps, climax beat, and failure paths, citing each ticket/PRD journey by its name and verbatim id. -->

## Artifacts and handoffs
<!-- open -->
<!-- Track `.working/` creative renders, user `imports/`, external design-tool prompts/outputs, and promoted `{run}/mockups/` or `{run}/wireframes/` paths linked inline in the spines. -->

## Open questions
<!-- open -->
<!-- optional. Unsettled UX questions with owner and revisit trigger; log blocking visual/behavioral decisions before Finalize. -->
