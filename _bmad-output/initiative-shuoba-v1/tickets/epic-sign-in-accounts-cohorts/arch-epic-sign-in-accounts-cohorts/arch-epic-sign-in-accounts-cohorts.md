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
The repo is greenfield (checked 2026-12-18): it holds only planning documents, `docs/` and BMAD files. There is no `apps/`, `packages/` or `supabase/` folder yet. This epic creates the [directory scaffold](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#structural-seed-and-operations) of the arch spine and the first contracts of its [Contract index](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#contract-index): schema, generated types, event list and error codes. No existing data, test or telemetry pattern constrains this design.

## Story seam contracts
<!-- open -->
These contracts serve only this epic's two apps, so no `contract.yaml` is emitted. All calls send the caller's Supabase access token, except `auth-login`. All errors use the spine format `{ code, message }`; the apps map `code` to Vietnamese text.

**Edge Functions** (service role inside; each checks the caller's role and center first)

| Function | Caller | Input | Success output | Error codes |
|---|---|---|---|---|
| `auth-login` | Both apps, no token | `{ identifier, password, app: "learner" \| "admin" }` | `{ access_token, refresh_token, expires_at, must_set_password }` | `INVALID_CREDENTIALS`, `LOCKED_OUT` (+ `retry_after_seconds`), `WRONG_APP`, `ACCOUNT_LOCKED` |
| `account-set-password` | Learner app (S02, S10) | `{ current_password, new_password }` | `{ ok: true }` | `PASSWORD_TOO_SHORT`, `PASSWORD_SAME_AS_OLD`, `INVALID_CREDENTIALS` |
| `admin-create-account` | Admin website | `{ role: "learner", full_name, username, phone, cohort_id }` or `{ role: "admin", full_name, username, phone? }` | `{ account_id, username, phone, one_time_password }` | `USERNAME_INVALID`, `USERNAME_TAKEN`, `PHONE_INVALID`, `PHONE_TAKEN`, `FORBIDDEN` |
| `admin-reset-password` | Admin website | `{ account_id }` | `{ username, phone, one_time_password }` | `FORBIDDEN`, `NOT_FOUND` |
| `admin-anonymize-account` | Admin website | `{ account_id, confirm_username }` | `{ ok: true, anonymous_label }` | `FORBIDDEN`, `CONFIRMATION_MISMATCH` |

- `identifier` is a username or a phone number. `auth-login` treats it as a phone when it starts with `+` or `0` and holds only digits after that; it normalizes `0…` to `+84…`.
- `app: "admin"` with a learner account, or `app: "learner"` with an admin account, returns `WRONG_APP` (INV-3).
- `one_time_password` appears only in that one response. The database stores only the hash (BR-05).
- Only `super_admin` may send `role: "admin"` or reset or lock an admin account.

**SQL functions** (called by the apps through RPC; all limited to the caller's center)

| Function | Caller | Returns / does |
|---|---|---|
| `is_session_active()` | Every policy | True while the token's session exists; for admin roles also refreshed within 7 days (AD-5) |
| `can_access_course(course_id)` | Policies (E01, E03, E04) | True while an active enrollment's access end date has not passed, Vietnam time (AD-6) |
| `get_my_courses()` | Learner app S03 | One row per enrollment: course name, cohort name, access end date, `is_expired`, `days_left` |
| `get_my_account()` | Learner app S10 | Full name, username, phone, `must_set_password` |
| `change_my_phone(phone)` | Learner app S10 | Replaces the login phone; error `PHONE_INVALID` or `PHONE_TAKEN` |

The admin website reads and writes `courses`, `cohorts`, `enrollments` and the non-login columns of `accounts` directly under admin policies (spine convention "Mutations").

**Shared code** in `packages/shared`: `validateUsername`, `validatePhone`, `validatePassword`, the error code list in `src/errors.ts`, and the event `login_succeeded { account_id }` in `src/analytics/events.ts`.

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
