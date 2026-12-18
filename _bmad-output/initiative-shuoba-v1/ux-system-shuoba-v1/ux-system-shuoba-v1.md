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
| **Admin website** (`apps/admin`) | Web app on computers | Teachers (admin), center owner (super_admin) | Follows the **style** of the Figma community file "Web administrativa (CMS) 2024" by Hector Corona, CC BY 4.0 ([Thành's copy in Figma](https://www.figma.com/design/KPrgbcHIw6OzZN3ocFXu1t/Web-administrativa---CMS--2024--Community-?node-id=0-1); references: [list page](imports/figma-cms-list-page.png), [empty state](imports/figma-cms-empty-state.png), [form modal](imports/figma-cms-form-modal.png), [cover](imports/admin-reference-rium-cms-2024.png)). **Colors come from the ShuoBa logo, not from the template, and deep red is used sparingly** (Thành, 2026-12-18) |

**Admin style taken from the Figma template** (read from the file on 2026-12-18): white left sidebar with a soft right shadow; brand name, then the signed-in person (avatar, name, role); navigation groups with an outline icon, and sub-items marked by small colored ring dots; light grey canvas; large page title; a full-width white search strip under the title; one solid primary button with a soft colored shadow, and a quiet text filter ("Filter: All") on the right; data table on a white card with light grey header text, thin dividers and no outer border; status pills; an edit icon per row; a centered empty-state message with a primary button; forms in a modal with section headings in two columns; Poppins-like geometric type.

**Deliberate changes from the template:**
- Template navy and accent blue are replaced by ShuoBa colors. Deep red appears only on the primary button, the active navigation item, links and the modal's thin top line (Thành: not too much deep red).
- Poppins has no Vietnamese character set, so the admin website uses **Be Vietnam Pro**, a geometric face of the same family look that is designed for Vietnamese.
- Form fields are boxed instead of underline-only, so empty fields are easy to see; the modal header is white with a thin red top line instead of a solid navy band.
- Status pills use soft tinted backgrounds with dark text, and table header text is darkened, so every label passes contrast.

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
