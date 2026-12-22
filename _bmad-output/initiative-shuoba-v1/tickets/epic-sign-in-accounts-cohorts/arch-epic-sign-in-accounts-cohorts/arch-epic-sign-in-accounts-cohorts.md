---
title: "E01 Sign-in, accounts and cohorts — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.0.0
status: final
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
- [Context and inherited spine](#context-and-inherited-spine) — owned capabilities, OKRs, invariants, binding spine decisions
- [Codebase grounding](#codebase-grounding) — greenfield repo
- [Story seam contracts](#story-seam-contracts) — Edge Functions, SQL functions, shared code
- [Data schema and migrations](#data-schema-and-migrations) — tables, sessions, audit, anonymization, policies, migration order
- [Component and state flows](#component-and-state-flows) — login sequence, session ending, account status
- [Invariants and decisions](#invariants-and-decisions) — AD-19..AD-25
- [Stack](#stack) — test tools, Capacitor, macOS runner
- [Spine impact and deferred](#spine-impact-and-deferred) — spine and epic ticket impact, build-time details
- [Open questions](#open-questions) — TQ-1 and inherited UX questions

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
- Only `super_admin` may send `role: "admin"`. A `super_admin` resets and locks admin accounts with the same functions (Thành, 2026-12-18). A `super_admin` who forgets a password gets a reset from a repo script run by the ShuoBa team.

**SQL functions** (called by the apps through RPC; all limited to the caller's center)

| Function | Caller | Returns / does |
|---|---|---|
| `is_session_active()` | Every policy | True while the token's session exists; for admin roles also refreshed within 7 days (AD-5) |
| `can_access_course(course_id)` | Policies (E01, E03, E04) | True while an active enrollment's access end date has not passed, Vietnam time (AD-6) |
| `get_my_courses()` | Learner app S03 | One row per enrollment: course name, cohort name, access end date, `is_expired`, `days_left` |
| `get_my_account()` | Learner app S10 | Full name, username, phone, `must_set_password` |
| `change_my_phone(phone)` | Learner app S10 | Replaces the login phone; error `PHONE_INVALID` or `PHONE_TAKEN` |
| `set_account_status(account_id, status)` | Admin website A07, A11 | Locks or unlocks an account in the caller's center; a lock ends the account's sessions; only `super_admin` may target an admin account |

The admin website reads and writes `courses`, `cohorts`, `enrollments` and the non-login columns of `accounts` directly under admin policies (spine convention "Mutations").

**Shared code** in `packages/shared`: `validateUsername`, `validatePhone`, `validatePassword`, the error code list in `src/errors.ts`, and the event `login_succeeded { account_id }` in `src/analytics/events.ts`.

## Data schema and migrations
All tables live in the `public` schema with row-level security on (AD-2). Ids are UUIDs made by the database. Every table except `centers` and `login_attempts` carries `center_id` (AD-17).

```mermaid
erDiagram
  centers ||--o{ accounts : has
  centers ||--o{ courses : owns
  courses ||--o{ cohorts : "studied by"
  accounts ||--o{ enrollments : "enrolled in"
  courses ||--o{ enrollments : grants
  cohorts |o--o{ enrollments : "groups (optional)"
  accounts ||--o{ audit_log : "acts / acted on"
  accounts ||--o{ auth_sessions : "device sessions (Supabase auth.sessions)"
```

| Table | Columns (type, rule) | Keys and indexes |
|---|---|---|
| `centers` | `id`, `name text`, `created_at` | Created by a repo script, no screen |
| `accounts` | `id uuid` = Supabase auth user id; `center_id`; `role` (`learner`, `admin`, `super_admin`); `full_name text`; `username citext` (BR-02a check, never updated); `phone text null` (E.164); `status` (`active`, `locked`, `anonymized`); `device_limit int default 1` (learners only); `must_set_password bool`; `created_via` (`admin`; later `self_signup`) (AD-14); `created_by uuid null`; `created_at`; `anonymized_at null` | Unique `username` across all centers; unique `phone` where not null; index `(center_id, role, status)` |
| `courses` | `id`, `center_id`, `name text`, `status` (`active`, `hidden`), `created_at` | E01 creates name-only courses (Thành, 2026-12-18); E02 adds content columns and tables |
| `cohorts` | `id`, `center_id`, `course_id`, `name text`, `end_date date`, `status` (`active`, `hidden`), `created_at` | Index `(center_id, status)` |
| `enrollments` | `id`, `center_id`, `account_id`, `course_id`, `cohort_id null`, `access_end_date date`, `status` (`active`, `removed`), `created_via` (`admin`; later `purchase`), `created_at` | Unique `(account_id, cohort_id)`; index `(account_id, status)`; trigger: `cohort.course_id` equals `course_id` |
| `audit_log` | `id`, `center_id`, `actor_id`, `action`, `target_account_id null`, `target_enrollment_id null`, `target_cohort_id null`, `details jsonb`, `created_at` | Insert only: no update or delete policy for any role; index `(center_id, action, created_at)` |
| `login_attempts` | `id`, `identifier text` (normalized), `succeeded bool`, `created_at` | Index `(identifier, created_at)`; only `auth-login` reads and writes; rows older than 1 day are purged |

**Device sessions** are the rows of Supabase's own `auth.sessions` table. The access token carries `session_id`; `is_session_active()` looks it up, and for admin roles also checks `refreshed_at` within 7 days (AD-5). `auth-login` deletes a learner's oldest rows above `device_limit`. No own table is needed. The `session_id` claim is listed in the [Supabase JWT claims reference](https://supabase.com/docs/guides/auth/jwt-fields) (checked 2026-12-18). Story 1 checks the `refreshed_at` column against the live project (TQ-1).

**Audit actions:** `account_created`, `password_reset`, `device_limit_changed`, `access_end_date_changed`, `enrollment_added`, `enrollment_removed`, `account_locked`, `account_unlocked`, `account_anonymized`, `cohort_hidden`, `course_hidden`. `details` holds ids and changed dates or numbers only, never names, usernames or phone numbers, so anonymization erases personal data everywhere (AD-18). OKR-6 counts distinct `target_account_id` with `password_reset` per month.

**Who writes audit rows:** the Edge Functions write `account_created`, `password_reset` and `account_anonymized`. `set_account_status()` writes `account_locked` and `account_unlocked`. Database triggers on `accounts`, `enrollments`, `cohorts` and `courses` write the other actions when an admin changes a device limit, access end date, enrollment or status, so a direct table write cannot skip the log.

**Anonymization (AD-18):** `full_name` becomes "Học viên đã xoá"; `username` becomes `deleted-<8 random chars>`; `phone` becomes null; `status` becomes `anonymized`. `admin-anonymize-account` bans the auth user, replaces its email and password with random values and ends its sessions. Enrollments and later learning records keep the same `account_id`.

**Row-level security pattern:** role and `center_id` come from the token's app metadata, set only by Edge Functions. Every policy requires `is_session_active()` and `center_id = current_center_id()`. Learners read only their own `accounts` row and enrollments, and courses where `can_access_course(id)` is true. Admin roles read and write their center's `courses`, `cohorts`, `enrollments` and `accounts` (no login columns). Only Edge Functions write `role`, `username`, `status = anonymized` and passwords. Only `set_account_status()` writes `locked` and `active`.

**Migration sequence** (`supabase/migrations/`, forward-only; development project reset is the rollback):
1. Types and `centers`, `accounts`
2. `courses`, `cohorts`, `enrollments` with the course-match trigger
3. `audit_log`, `login_attempts`
4. Helpers `current_center_id()`, `current_role()`, `is_session_active()`, `can_access_course()`
5. Row-level security policies on every table
6. Learner RPCs `get_my_courses()`, `get_my_account()`, `change_my_phone()`
7. Seed script (not a migration): one center and its first `super_admin`

## Component and state flows
**Login (`auth-login`)**, happy and failure paths:

```mermaid
sequenceDiagram
  participant App as Learner app or admin website
  participant EF as auth-login
  participant DB as Postgres
  participant Auth as Supabase Auth
  App->>EF: identifier, password, app
  EF->>DB: count failed login_attempts for identifier in last 15 min
  alt 10 or more
    EF-->>App: LOCKED_OUT, retry_after_seconds
  end
  EF->>DB: find account by username or phone
  EF->>Auth: sign in with internal email + password
  alt no account or wrong password
    EF->>DB: insert failed attempt
    EF-->>App: INVALID_CREDENTIALS (same for both cases)
  end
  alt account locked or anonymized
    EF-->>App: ACCOUNT_LOCKED
  end
  alt role does not match app
    EF->>Auth: end the new session
    EF-->>App: WRONG_APP
  end
  EF->>DB: insert succeeded attempt
  opt learner
    EF->>DB: delete oldest auth.sessions above device_limit
  end
  EF-->>App: tokens, must_set_password
  App->>App: track login_succeeded (learner only)
```

- `ACCOUNT_LOCKED` shows "Tài khoản đã bị tạm khoá. Hãy liên hệ giáo viên." (Thành, 2026-12-18).
- `ACCOUNT_LOCKED` and `WRONG_APP` are returned only after the password matched, so they do not reveal that an identifier exists.
- The app routes by `must_set_password`: true opens only S02 (BR-04); false opens S03 or A08.

**Ending a session:** an ended session's next data request fails the `is_session_active()` check. The learner app maps that failure to `SESSION_ENDED` and returns to S01 with the "điện thoại khác" message (E01-REQ-11a). Triggers: newer login above the device limit, password reset, account lock, anonymization, logout.

**Account status:**

```mermaid
stateDiagram-v2
  [*] --> must_set_password: admin creates account
  must_set_password --> active: learner sets personal password
  active --> must_set_password: admin resets password (sessions end)
  active --> locked: admin locks (sessions end)
  must_set_password --> locked: admin locks
  locked --> active: admin unlocks
  active --> anonymized: admin anonymizes
  locked --> anonymized: admin anonymizes
  anonymized --> [*]
```

`must_set_password` is the `accounts.must_set_password` flag on an `active` account, shown here as a state for clarity.

**Enrollment access:** an enrollment grants access WHILE `status = active` and today in Vietnam time is on or before `access_end_date`. No job changes rows at expiry; `can_access_course()` computes the result on every request (AD-6). Changing the end date or removing the enrollment takes effect on the next request (E01-REQ-30, E01-REQ-31).

## Invariants and decisions
Local decisions continue above the arch spine's highest id (AD-18). All were confirmed by Thành on 2026-12-18.

### AD-19 — Account secrets only through five Edge Functions
- **Binds:** E01; later store work
- **Prevents:** passwords, roles or login names changed by a direct table write that skips the rules.
- **Rule:** Only `auth-login`, `account-set-password`, `admin-create-account`, `admin-reset-password` and `admin-anonymize-account` change passwords, `role`, `username` or the `anonymized` status. A `super_admin` resets and locks admin accounts through the same functions.

### AD-20 — Server-made one-time passwords, shown once
- **Binds:** E01
- **Prevents:** weak or reused temporary passwords; passwords visible to admins later (BR-05).
- **Rule:** The Edge Function makes the one-time password: 8 characters without 0, O, 1 or l (BR-03). The response shows it once. The system stores only the Supabase Auth hash.

### AD-21 — Enrollment belongs to a course; cohort is optional
- **Binds:** E01, E03, E04; later payment
- **Prevents:** a rebuild when store buyers get course access without a cohort (AD-14).
- **Rule:** Each enrollment has a `course_id`. The `cohort_id` is optional. IF an enrollment has a cohort, THEN a database trigger requires the cohort's course to equal the enrollment's course. `can_access_course()` reads only enrollments.

### AD-22 — Login names unique across all centers
- **Binds:** all
- **Prevents:** a login that matches two accounts in different centers, because the login screen asks for no center (AD-17).
- **Rule:** The database keeps `username` unique without case across all centers. The database keeps a not-null `phone` unique across all centers.

### AD-23 — Audit log holds no personal data and is insert-only
- **Binds:** all
- **Prevents:** names or phone numbers left behind after anonymization (AD-18); edited history.
- **Rule:** `audit_log.details` holds ids, dates and numbers only. No role has an update or delete policy on `audit_log`.

### AD-24 — Device sessions are Supabase `auth.sessions`
- **Binds:** E01, E03, E04
- **Prevents:** a second session table that drifts from the real tokens.
- **Rule:** `is_session_active()` looks up the token's `session_id` in `auth.sessions`. Logout, a newer login above the device limit, password reset, lock and anonymization delete the account's rows in `auth.sessions`.

### AD-25 — Status errors only after a correct password
- **Binds:** E01
- **Prevents:** strangers learning which usernames or phone numbers exist.
- **Rule:** `auth-login` returns `ACCOUNT_LOCKED` or `WRONG_APP` only after the password matches. Every other failure returns `INVALID_CREDENTIALS`.

**Check against OKRs and invariants:** `login_succeeded` and `accounts.created_at` feed first-video activation (OKR-2); `password_reset` audit rows feed password help (OKR-6); one active device (INV-1) holds through AD-24 and AD-5; course access (BR-06) and end date (INV-4) hold through AD-21 and AD-6; no hard delete (BR-13) holds because no table offers delete to any role; hidden passwords (BR-05) hold through AD-20. No conflict with a spine decision.

## Stack
The arch spine [Stack](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#stack) applies unchanged. This epic adds the test tools the spine left to E01 and pins Capacitor for the proof builds (AD-13). Versions checked on npm on 2026-12-18; builders pin the latest patch.

| Name | Version | Use |
|---|---|---|
| Vitest | 5.1 | Unit tests in `packages/shared` and both apps |
| Playwright (`@playwright/test`) | 1.66 | End-to-end tests of login, set password and account creation |
| pgTAP through `supabase test db` | Supabase CLI 3.6 | Database tests: row-level security, `can_access_course()`, `is_session_active()` |
| Capacitor (`@capacitor/core`, `cli`, `android`, `ios`) | 9.2 | Proof builds of the learner app shell |
| Postgres `citext` extension | built in | Case-insensitive `username` |
| GitHub Actions macOS runner | GitHub-hosted | Builds the iOS proof build; no own Mac and no Apple Developer account needed for an unsigned simulator build (Thành, 2026-12-18) |

## Spine impact and deferred
**Spine impact:** none to the arch spine decisions. The spine [Contract index](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#contract-index) row "Edge Function inputs and outputs" already points to each epic's `arch-epic` folder; this document fills it for E01. Error codes in this document start `packages/shared/src/errors.ts`.

**Epic ticket impact:** Sofia added E01-REQ-44 (`super_admin` resets admin passwords, AD-19), E01-REQ-45 and E01-REQ-46 (an account lock ends learner sessions at once), and lock as a session-ending trigger in E01-REQ-12 ([PR #10](https://github.com/Thanhtht/shuoba-app/pull/10)).

**Deferred to `bmad-build`** (decided at build time against the code):
- Exact SQL of tables, policies, functions and the trigger
- Policy names and test file layout
- The random character source for one-time passwords and anonymous labels
- How `auth-login` purges `login_attempts` older than 1 day (inside the function or a scheduled job)
- Vietnamese text for each error code in the `vi` message file, except texts fixed by the epic and this document
- The GitHub Actions workflow file for the proof builds

## Open questions
- **TQ-1 — `refreshed_at` column:** Does `auth.sessions` in the live Supabase project keep `refreshed_at` for the 7-day admin idle check (AD-5)? Owner: builder of story 1. IF the column is missing, THEN `is_session_active()` uses the session's `updated_at`.
- **Inherited UX-OQ-4 — Web address** for Zalo links and the install guide. Owner: Thành. Needed before the first deploy.
- **Inherited UX-OQ-5 — Client review of the mockups.** Resolved 2026-12-22: Dũng reviewed the mockups (reported by Thành).
