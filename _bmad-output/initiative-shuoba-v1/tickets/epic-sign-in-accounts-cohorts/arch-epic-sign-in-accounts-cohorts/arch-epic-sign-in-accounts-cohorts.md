---
title: "E01 Sign-in, accounts and cohorts — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 0.1.0
status: draft
created: "2026-12-18"
updated: "2026-12-18"
sources:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
---

# E01 Sign-in, accounts and cohorts — Epic Technical Design

## Table of Contents

## Context and inherited spine
<!-- open -->
Readers: builders and coding agents who build the stories of the [Sign-in, accounts and cohorts epic](../epic-sign-in-accounts-cohorts.md). This document fixes the tables, SQL helpers and Edge Function inputs and outputs that more than one story of this epic, or a later epic, depends on.

**Owns:** learner login and accounts (CAP-1), admin accounts and cohorts (CAP-2). **Driving requirements:** E01-REQ-01..E01-REQ-40 in the [epic Requirements](../epic-sign-in-accounts-cohorts.md#requirements).

**Target OKRs:** first video within 7 days (OKR-2, Passable 60% / Good 80%) needs `login_succeeded` and the account creation date; password help (OKR-6, Passable ≤ 15% / Good ≤ 5%) needs the admin reset audit rows; BRD acceptance (OKR-1).

**Invariants:** admin-only accounts (BR-01), unique login names (BR-02, BR-02a), one active device (INV-1), password rules (BR-03, BR-04, BR-05), course access (BR-06), access end date (INV-4), no hard delete (BR-13), learners only in the learner app (INV-3).

**Binding parent decisions** from the [arch spine](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions), read-only here:
- Monorepo with two apps and one shared package (AD-1)
- Supabase is the whole backend; every table has row-level security (AD-2)
- Secrets stay in Edge Functions (AD-3)
- Login by username or phone through `auth-login`, internal email, 10 fails / 15 min lockout (AD-4)
- Device limit checked on every request by `is_session_active()`; learner session no time limit, admin 7 days idle (AD-5)
- `can_access_course()` decides course access; access ends at end of day Vietnam time (AD-6)
- No hard delete (AD-10)
- `track()` wrapper and one event list (AD-12)
- Capacitor proof builds at the end of this epic (AD-13)
- Enrollment is the only access grant; account records how it was created (AD-14)
- Everything to rebuild the backend lives in the repo; dev and prod projects (AD-15, AD-16)
- `center_id` on every center-owned record (AD-17)
- Account deletion means anonymization (AD-18)

## Codebase grounding
<!-- open -->

## Story seam contracts
<!-- open -->

## Data schema and migrations
<!-- open -->

## Component and state flows
<!-- open -->

## AI and probabilistic boundaries
<!-- settled out: no LLM, RAG or ML component in this epic -->

## Invariants and decisions
<!-- open -->

## Stack
<!-- open -->

## Spine impact and deferred
<!-- open -->

## Open questions
<!-- open -->
