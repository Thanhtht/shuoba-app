---
title: "ShuoBa v1 — Architecture Spine"
template: arch-spine
label: "Architecture Spine"
version: 1.4.0
status: final
created: "2026-12-17"
updated: "2026-12-25"
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
  - docs/client-input/shuoba-brd-v1.md
---

# ShuoBa v1 — Architecture Spine

## Table of Contents
- [Context and inherited invariants](#context-and-inherited-invariants) — planning facts, changes to the PRD, OKR bounds, invariants
- [Coupling radar](#coupling-radar) — cross-epic signals
- [Design paradigm and boundaries](#design-paradigm-and-boundaries) — apps, backend, who owns what
- [Invariants and decisions](#invariants-and-decisions) — AD-1..AD-18
- [Consistency conventions](#consistency-conventions) — naming, ids, dates, errors
- [Stack](#stack) — pinned versions
- [Structural seed and operations](#structural-seed-and-operations) — environments, costs, backups, folders, ERD
- [Contract index](#contract-index) — where shared contracts will live
- [Capability map](#capability-map) — epic → module → decisions
- [Explicitly deferred decisions](#explicitly-deferred-decisions)
- [Open questions](#open-questions)

## Context and inherited invariants
Readers: builders and coding agents who build epics E01–E05 of [ShuoBa v1](../initiative-shuoba-v1.md). This spine fixes only what two epics could build incompatibly. Per-epic schemas and payloads belong in each epic's `arch-epic`.

Builds on the [Initiative PRD](../prd-shuoba-v1/prd-shuoba-v1.md) and the client [BRD v1](../../../docs/client-input/shuoba-brd-v1.md). No parent `arch-enterprise` exists. The repo is greenfield: no application code yet.

**Planning facts** (Thành, 2026-12-17)
- **Scale:** about 300 active learners in year one. Every sizing and cost figure below uses 300.
- **Who builds and maintains:** Thành, with coding agents, in the first phase. Prefer the most common, well-documented technology, so another developer can take over later.
- **Stakes:** an internal partnership, not a contract. Dũng owns the idea, business and content; Thành owns the software. "Client acceptance" (OKR-1) means Dũng and Thành sign off together.

**Changes to the PRD** (decided by Thành, accepted by Dũng on 2026-12-17)

| PRD says | This spine says | Where |
|---|---|---|
| One admin role (BR-01) | `admin` per teacher plus `super_admin` who manages admin accounts | Design paradigm, Roles |
| One center implied | Data separated by center from day one; v1 runs one center | AD-17 |
| No hard delete (BR-13) | Still true; a deletion request anonymizes the account and keeps learning records | AD-18 |

**OKR bounds the architecture must clear** (from [OKRs](../prd-shuoba-v1/prd-shuoba-v1.md#okrs)):

| OKR | Passable / Good | What the architecture must provide |
|---|---|---|
| Activation (OKR-2) | 60% / 80% | Event "first video finished" per account, joined to account creation date |
| Weekly use (OKR-3) | 40% / 60% | A "studied" event per learner per day |
| Lesson completion (OKR-4) | 40% / 65% | Lesson completion records with date (database, not analytics) |
| Funnel drop-off (OKR-5) | ≤ 40% / ≤ 25% | Funnel events login → course → video → quiz → pass, same names everywhere |
| Password help (OKR-6) | ≤ 15% / ≤ 5% | Admin reset log |
| Playback errors (counter-metric) | < 5% of plays | Event for a video play that fails to start |

**Inherited invariants** (from [Invariants](../prd-shuoba-v1/prd-shuoba-v1.md#invariants)), all enforced on the server: admin-only accounts (BR-01), unique login names (BR-02, BR-02a), one active device (INV-1), password rules (BR-03, BR-04, BR-05), course access (BR-06), access end date (INV-4), private video with 3-hour links (BR-07), watermark (INV-2), video size (BR-08), server grading (BR-09, BR-10), completion (BR-11, BR-12), no hard delete (BR-13), lessons in order (BR-14, BR-14a), learners only in the learner app (INV-3).

**Shared nouns** are used verbatim from [Shared nouns and seams](../prd-shuoba-v1/prd-shuoba-v1.md#shared-nouns-and-seams): Account, Course, Lesson, Video, Vocabulary item, Question, Cohort, Enrollment, Quiz attempt, Lesson completion, Device session, Analytics event.

## Coupling radar
Cross-epic signals found in the PRD (no epic tickets exist yet):

| Signal | Epics touched | Settled by |
|---|---|---|
| Course access check (enrollment active, end date not passed) is read by every learner-facing query | E01, E03, E04 | AD-6 |
| Device session validity must be checked on every learner request, not only at login | E01, E03, E04 | AD-5 |
| Analytics event names are emitted in E01–E04 and read in E05 | all | AD-12, conventions |
| Lesson unlock state is shown in E03 and changed by E03 ("Done") and E04 (quiz pass) | E03, E04 | AD-9 |
| iPhone full screen can hide the watermark (PRD risk, saved for E03) | E03 | AD-7 |
| Account model must later accept self sign-up and payment | E01, later | AD-14 |
| Roles (learner, admin, super admin) are checked by policies in every epic | all | Design paradigm, Roles |

## Design paradigm and boundaries
**Paradigm:** two static single-page apps on one managed backend (Supabase). There is no custom application server. Business rules live in the database (row-level security policies and SQL functions). Code that needs a secret key runs in Supabase Edge Functions.

| Part | What it is | Owns |
|---|---|---|
| **Learner app** (`apps/learner`) | PWA for phones, Vietnamese UI | Screens S01–S11; watermark player; analytics capture |
| **Admin website** (`apps/admin`) | SPA for computers | Screens A01–A07, cohort overview, Excel export, analytics view |
| **Shared package** (`packages/shared`) | TypeScript code used by both apps | Generated database types, Supabase client setup, event names, validation rules (username, password) |
| **Database** (Supabase Postgres) | Tables, row-level security, SQL functions | All records; access, grading, unlock and completion rules |
| **Edge Functions** (Supabase) | Small server functions with secrets | Login by username or phone, account creation and password reset, text-to-speech generation |
| **File storage** (Supabase Storage) | Private buckets | Videos, pronunciation audio, lesson note images |
| **Analytics** (PostHog Cloud) | Third-party service | Product events, funnels, error counts |

**Dependency direction:** apps depend on `packages/shared` and on the backend; the backend never calls the apps. The learner app never imports admin code (INV-3).

```mermaid
flowchart LR
  subgraph CF[Cloudflare Pages]
    LA[Learner app PWA]
    AW[Admin website]
  end
  SH[packages/shared] --> LA
  SH --> AW
  LA -->|JWT, RLS-checked queries, RPC| DB[(Postgres + RLS + SQL functions)]
  AW -->|admin JWT| DB
  LA -->|login| EF[Edge Functions]
  AW -->|create account, reset password, save vocabulary| EF
  EF -->|service role| DB
  EF -->|text| TTS[Google Cloud TTS]
  EF -->|audio file| ST[(Private Storage)]
  LA -->|signed links| ST
  LA -->|events| PH[PostHog]
  AW -->|reads dashboards| PH
```

**Backbones**
- **Auth:** Supabase Auth with password login. Role sits in the account record and in the token's app metadata, set only by Edge Functions.
- **Roles** (Thành, 2026-12-17; *changes* PRD BR-01 "one admin role"): `learner`; `admin`, one account per teacher, with all admin functions inside the admin's center; `super_admin`, who also creates, locks and unlocks admin accounts of that center. In v1 the ShuoBa team creates a new center with a script; there is no screen for it. Admin roles use only the admin website (INV-3).
- **Tenancy:** multi-center ready (Thành, 2026-12-17). v1 runs one center, but the data model and policies already separate centers (AD-17).
- **Audit:** each admin has an own account, so the audit log names the person. Admin actions that change accounts (create, reset password, change device limit, change access end date, hide, close) write one row to an audit log table. The password reset rows feed OKR-6.
- **Telemetry:** see AD-12.

## Invariants and decisions

### AD-1 — One repo, two apps, one shared package
- **Binds:** all
- **Prevents:** the learner app and admin website drifting apart on types, validation rules and event names.
- **Rule:** The repo is a pnpm workspace with `apps/learner`, `apps/admin` and `packages/shared`. Both apps use React, TypeScript and Vite. Database types are generated from the schema into `packages/shared`.
- **Why:** the most common, well-documented web stack; coding agents know it well; one person can maintain it.

### AD-2 — Supabase is the whole backend [ADOPTED]
- **Binds:** all
- **Prevents:** a second server, a second database, or business rules in app code that a modified app could skip.
- **Rule:** Every rule from the PRD Invariants is enforced in Postgres (row-level security or SQL function) or in an Edge Function. The apps only display results. Every table has row-level security turned on; a table without a policy is a build failure.
- **Why:** PRD seam and BRD choice; also satisfies "server enforces each rule" (BRD section 5).

### AD-3 — Secrets stay in Edge Functions
- **Binds:** all
- **Prevents:** the service key or the TTS key ending up in app code that anyone can read.
- **Rule:** The apps hold only the public Supabase key. The service role key, the Google TTS key and any later payment key exist only in Edge Function secrets.

### AD-4 — Login by username or phone through one Edge Function
- **Binds:** E01
- **Prevents:** two login paths with different rules; leaking whether a username or phone number exists.
- **Rule:** The `auth-login` Edge Function takes an identifier (username or phone) and a password. It looks up the account and signs in against Supabase Auth. Each auth user has an internal email built from the account id, never shown to anyone. Phone numbers are stored normalized (E.164, e.g. `+84…`, `+886…`) in the account record, not as Supabase phone auth (no SMS in v1). Every failed login returns the same message.
- **Rule (lockout):** IF an identifier has 10 failed logins within 15 minutes, THEN `auth-login` refuses that identifier for 15 minutes. There is no permanent lockout (keeps OKR-6 low). (Thành, 2026-12-17)
- **Why:** Supabase Auth has no "username" login. This keeps one door that later also serves phone sign-up.

### AD-5 — Device limit enforced on every request
- **Binds:** E01, E03, E04
- **Prevents:** an old phone that keeps working until its token expires; a device limit that only the app checks.
- **Rule:** The device limit applies to learner accounts only; admin accounts have no limit (Thành, 2026-12-17). After a successful learner login, `auth-login` ends the oldest sessions above the account's `device_limit` (v1 value 1). Every learner row-level security policy calls one SQL helper, `is_session_active()`, that checks the token's session id still exists. An ended session therefore loses data access at once.
- **Rule (session length):** A learner session has no time limit; it ends only at logout, a newer login above the device limit, or a password reset. An admin session ends after 7 days without use: for admin roles, `is_session_active()` also requires that the session was refreshed within 7 days. (Thành, 2026-12-17)
- **Rule (no project-wide timeout):** The Supabase project-wide "single session per user" and session timeout settings stay off, because they would apply to every role.
- **Why:** Supabase Pro has "single session per user", but only as a project-wide on/off. The PRD needs a per-account limit for later paid plans, so the rule is built in the database.

### AD-6 — One SQL helper decides course access
- **Binds:** E01, E03, E04
- **Prevents:** screens that disagree on whether a learner can see a course.
- **Rule:** One SQL function, `can_access_course(course_id)`, returns true only while the current account has an enrollment that is active and whose access end date has not passed. Every learner policy on course content, and the storage policy for videos and audio, calls this function. Access ends at the end of the access end date, Vietnam time (UTC+7) (Thành, 2026-12-17).

### AD-7 — Video: private MP4, 3-hour signed links, watermark in our own player
- **Binds:** E02, E03
- **Prevents:** public video links; a full-screen mode that hides the watermark (INV-2).
- **Rule:** Videos are MP4 (H.264 video, AAC audio) in a private bucket. The learner app requests a signed link valid 10,800 seconds; the storage policy allows it only when `can_access_course` is true. The player plays inline and has its own full-screen mode on its container, with the username overlay inside it. The app never uses the browser's native full-screen video player.
- **Accepted limits** (Thành, 2026-12-17): on iPhone, full screen fills the page and the learner rotates the phone; picture-in-picture and casting (AirPlay, Chromecast) are turned off because they cannot show the watermark. The player is our own controls on the browser's video element, without a player library (2026-12-24, AD-38 in the [E03 design](../tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md)). On an iPhone held upright, the player turns by 90 degrees in full screen (Thành, 2026-12-24).
- **Rule (preparing videos):** Teachers compress videos before upload with the free tool HandBrake, using a preset kept in `docs/` (720p, H.264, about 1 Mbps). The admin website rejects files that are not MP4 or are above the size limit, and says why. (Thành, 2026-12-17)
- **Why:** simple progressive MP4 plays on Android Chrome and iOS Safari without a streaming service. Adaptive streaming (HLS) is deferred.

### AD-8 — Pronunciation audio is generated once, on the server
- **Binds:** E02, E03
- **Prevents:** relying on the phone's Chinese voice; different apps calling different TTS providers.
- **Rule:** WHEN an admin saves a vocabulary item, the `tts-generate` Edge Function creates one MP3 with a zh-TW voice and stores it. The item shows "Audio pending" until the file exists. The provider and voice name are configuration, not code. Default provider: Google Cloud Text-to-Speech, Mandarin (Taiwan) voice.
- **Voice choice:** Google, Mandarin (Taiwan) voice (Thành, 2026-12-22; replaces the planned 20-word comparison with Azure). The text sent is Simplified Chinese, so E02 tests that the voice reads Simplified characters correctly before real use.
- **Teacher recording:** a teacher can replace the generated file with an own recording when the voice reads a word wrong (Thành, 2026-12-22).
- **Why:** Google's Standard and WaveNet voices are free up to 4 million characters a month; ShuoBa needs a few thousand.

### AD-9 — Completion and unlock are written only by the database
- **Binds:** E03, E04
- **Prevents:** the app marking lessons complete itself; E03 and E04 computing lesson locks differently.
- **Rule:** Lesson completions are written only by two SQL functions: `submit_quiz` (grades with answers stored apart, keeps every attempt, completes at 80% or more) and `mark_lesson_done` (lessons without a quiz). Lesson lock state is read only from one SQL function that applies BR-14 and BR-14a. Correct answers are in a table that learners cannot read; `submit_quiz` returns them after submission (BR-09).

### AD-10 — No hard delete
- **Binds:** all
- **Prevents:** losing learning history of past cohorts (BR-13).
- **Rule:** Courses, lessons, cohorts and accounts have a status (for example hidden, closed) instead of being deleted. Foreign keys to learning records use "restrict" on delete. The admin website offers hide or close, with a confirmation.

### AD-11 — Learning data stays in the database; product events go to analytics
- **Binds:** E04, E05
- **Prevents:** progress numbers that differ between the cohort overview and analytics.
- **Rule:** Progress, last study date, quiz scores and completions come only from the database (OKR-4, Excel export). PostHog holds behavior events (screens, video starts, errors) for funnels and activity (OKR-2, OKR-3, OKR-5).

### AD-12 — PostHog for product analytics, through one wrapper
- **Binds:** all
- **Prevents:** event names that differ between epics; personal data sent to a third party.
- **Rule:** Only `track()` in `packages/shared` sends events. Event names come from one list in that package. Events identify the learner by account id only; no name, username or phone is sent. The admin website shows the funnel and error dashboards from PostHog. E05 decides whether the admin website embeds a PostHog shared dashboard or links to it.
- **Why:** PostHog's free plan has 1 million events and 100,000 errors a month, with funnels built in.

### AD-13 — Native app later by wrapping the learner app (Capacitor)
- **Binds:** E01, E03 (now); store work (later)
- **Prevents:** a rewrite when the store version comes; browser-only code spread through screens.
- **Rule:** The future App Store and Google Play apps wrap the same learner app with Capacitor. Code that touches the device (install prompt, storage, full screen, later push and payment) sits behind small adapters in `apps/learner/src/platform/`. Screens never call browser device APIs directly. (Resolves PRD OQ-4; Thành chose this over React Native and Flutter on 2026-12-17, on condition that the store apps need no rewrite.)
- **Rule (proof builds):** E01 ends with a test Android build and a test iOS build of the learner app shell made with Capacitor. E03 repeats the test builds with the video player and watermark. IF a test build fails, THEN the epic is not done.
- **What the store work adds later** (not a rewrite): native screen-recording block on Android and recording detection on iPhone, push reminders, in-app purchase, store listings and review. Apple can reject a plain web wrapper, so the store apps ship with these native features.
- **Why:** one code base for web and stores; v1 reaches learners by a Zalo link with no store review; the admin website and the learner app share one language. Trade-off accepted: the PWA cannot block screen recording, only deter it with the watermark (INV-2).

### AD-14 — Room for self sign-up and payment, without building it
- **Binds:** E01
- **Prevents:** an account model that only works for admin-created learners.
- **Rule:** An Enrollment is the only thing that grants course access, whatever created it. An account records how it was created (`admin` in v1). A later payment creates an Enrollment with an access end date; no other access path is allowed. No payment tables are built in v1.

### AD-15 — Everything needed to rebuild the backend lives in the repo
- **Binds:** all
- **Prevents:** setup that exists only in a dashboard on Thành's account and gets lost at transfer to the client.
- **Rule:** Database changes are SQL migration files in `supabase/migrations`. Storage buckets, policies and Edge Functions are in the repo. Dashboard-only settings are listed in `docs/operations.md`. Secrets are not in the repo.

### AD-16 — Separate development and production projects
- **Binds:** all
- **Prevents:** tests that touch real learners' data.
- **Rule:** One free Supabase project for development and tests. One Pro project for real learners, created before teachers enter real course content (Thành, 2026-12-22; was "before the first real cohort"). Each app has a test site and a production site on Cloudflare Pages.

### AD-17 — Multi-center ready from day one
- **Binds:** all
- **Prevents:** a costly rebuild if other training centers later use ShuoBa, each seeing only its own learners and content.
- **Rule:** Every center-owned record (accounts, courses, cohorts, enrollments, learning records, audit log) carries a `center_id`. Every row-level security policy limits rows to the current account's center. Every storage path starts with the center id. v1 has one center.
- **Why:** Thành, 2026-12-17: one center only is too limiting. Adding centers later to a live database is much harder than starting with them. Store buyers (individual learners) belong to ShuoBa's own center.

### AD-18 — Account deletion means anonymization
- **Binds:** E01; store work (later)
- **Prevents:** a conflict between "no hard delete" (BR-13) and a learner's right to delete personal data, or Apple's rule that store apps offer in-app account deletion.
- **Rule:** WHEN an account deletion is requested, the system erases the full name, phone number, login and password, and replaces the username with an anonymous label. The system keeps learning records linked to the anonymous account, so cohort statistics stay correct. In v1 an admin runs the deletion on request; the in-app delete button comes with the store apps.
- **Why:** Thành, 2026-12-17. Vietnam's personal data protection law and Apple's App Store rules both expect deletion. Legal review happens before store launch.

## Consistency conventions
| Concern | Convention |
|---|---|
| Table and column names | `snake_case`, plural table names (`accounts`, `enrollments`, `quiz_attempts`); shared nouns from the PRD, no synonyms |
| Ids | UUID primary keys generated by the database; never show ids to learners |
| Usernames | Stored lower case; rules (3–30 chars, `a-z 0-9 . _ -`) live once in `packages/shared` and once in the database check |
| Phone numbers | E.164 text (`+84…`, `+886…`) |
| Dates and times | `timestamptz` in UTC in the database; access end date is a `date`; shown in the user's local time |
| Event names | `object_action`, lower snake case, past tense (`video_started`, `quiz_submitted`, `lesson_completed`); list in `packages/shared/src/analytics/events.ts` |
| SQL functions called by apps | verb first (`submit_quiz`, `mark_lesson_done`, `get_course_lessons`) |
| Edge Functions | kebab case (`auth-login`, `admin-create-account`, `tts-generate`) |
| Errors to the apps | `{ code, message }`; `code` is a stable string (`ACCESS_EXPIRED`, `SESSION_ENDED`); apps map codes to Vietnamese text |
| UI text | All screen text comes from one message file per language (`vi` in v1); no text is written inside screens. Ready for more languages (Thành, 2026-12-17) |
| Vocabulary meanings | A vocabulary item stores meanings per language code (`vi` in v1), so later Indonesian, Thai or English meanings need no data rework |
| Chinese text | Simplified characters (Dũng, 2026-12-22; was Traditional); romanization field named `pinyin`; no zhuyin (OQ-2 resolved 2026-12-22) |
| Files in storage | Three private buckets (`lesson-videos`, `lesson-audio`, `lesson-images`); paths start with `{center_id}` and hold the lesson id; every upload gets a new file name ([E02 design](../tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md), AD-31) |
| Mutations | Learner app changes data only through SQL functions; admin website writes tables directly under admin policies, through SQL functions where a content rule applies (AD-28, E02 design), or through Edge Functions for accounts |
| Logging | Edge Functions log JSON lines; never log passwords or tokens |
| Config | Environment variables named `VITE_*` in apps (public only), secrets only in Edge Functions |

## Stack
Versions checked on npm on 2026-12-17. Builders pin the latest patch of these major versions.

| Name | Version |
|---|---|
| Node.js | 22 LTS (Vite needs ≥ 20.19) |
| pnpm | 12.x |
| TypeScript | 7.0 |
| React | 19.3 |
| Vite | 8.4 |
| vite-plugin-pwa | 2.0 |
| React Router | 8.5 |
| TanStack Query | 5.108 |
| Tailwind CSS | 4.3 |
| @supabase/supabase-js | 2.120 |
| Supabase CLI | 3.6 |
| posthog-js | 1.465 |
| write-excel-file (admin export; replaced ExcelJS on 2026-12-25, AD-50 in the [E04 design](../tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md)) | 4.1 |
| Capacitor (later, store apps) | 9.x |
| Google Cloud Text-to-Speech | API v1, Mandarin (Taiwan) voice |
| Hosting | Cloudflare Pages (static sites; replaced Netlify on 2026-12-22) |

Test tools (Vitest, Playwright, pgTAP through `supabase test db`) are chosen by E01 when the first tests are written.

## Structural seed and operations
**Environments**

| Environment | Supabase | Cloudflare Pages | Who uses it |
|---|---|---|---|
| Development | Free project (pauses after 1 week idle) | `shuoba-app` and `shuoba-app-admin`, built from `main`; pull request previews are off to save builds | Builders, Thành's tests |
| Production | Pro project | `learner` site and `admin` site | Real learners and the center |

Both start on Thành's accounts (Thành, 2026-12-17) and may move to Dũng's accounts later (PRD risk "Account ownership transfer"). Each service is opened as an organization or team named ShuoBa, not as a personal space, so a later change of owner means adding the new owner as a member. AD-15 keeps any move a copy, not a rebuild. Store developer accounts (Apple, Google Play) are opened later in the business's name, because moving published apps between accounts is hard.

**Cost envelope** (prices checked 2026-12-17; 1 USD ≈ 26,000 VND, approximate)

| Item | During build | With real learners | Notes |
|---|---|---|---|
| Supabase | 0 | 25 USD/month (Pro) | Free plan: 1 GB files (about 20 videos of 50 MB) and 5 GB traffic a month, sample content only (checked 2026-12-22). Pro includes 100 GB storage, 250 GB video traffic, daily backups kept 7 days |
| Video traffic above 250 GB | — | 0.09 USD per GB (≈ 9 USD per 100 GB) | A 10-minute 720p video ≈ 80 MB; 300 learners × 10 such plays a month ≈ 240 GB. Video length is not known yet (OQ-B) |
| Google TTS | 0 | 0 | Standard and WaveNet voices: free up to 4 million characters a month; 10,000 words ≈ 40,000 characters. Needs a billing card; above the limit Google charges about 4 USD per 1 million characters instead of stopping (checked 2026-12-22) |
| PostHog | 0 | 0 | Free up to 1 million events a month; 300 learners × 30 events × 30 days ≈ 270,000 |
| Cloudflare Pages | 0 | 0 | Free plan: 500 builds a month for the whole account, unlimited bandwidth. At the limit new builds stop; live sites should stay up (expected, not stated in Cloudflare's limits page). Only app files; videos come from Supabase |
| **Total** | **0** | **about 25 USD/month (≈ 650,000 VND)** | Rises only with heavy video use |
| Later, store apps | — | Apple 99 USD/year, Google 25 USD once | Opened in the center's name |

**Spend caps:** set a Supabase usage alert at 200 GB video traffic a month; keep Supabase "spend cap" on until the client agrees to pay overage; set a Google Cloud budget alert at 5 USD/month; PostHog billing limit 0 USD.

**Operational envelope**
- **Backups:** Pro daily backups, kept 7 days. Point-in-time recovery is not needed in v1.
- **Extra backups** (Thành, 2026-12-17; built in the last epic, before real learners): a weekly automatic copy of the database to storage outside Supabase. Supabase backups do not include files, so teachers keep the original videos in a shared Google Drive folder.
- **Recovery target** (Thành, 2026-12-17): fix an outage within 1 day; lose at most 1 day of data. No 24/7 on-call and no standby system.
- **Alerts:** error spikes, spend and usage alerts, and outage notices go to Thành's email.
- **Scale:** sized for about 300 active learners in year one; no caching layer or queue is needed. Re-check above 3,000.
- **Video size:** 50 MB per file on the free plan (BR-08); on Pro the bucket limit is set to 200 MB (about 25 minutes at 720p).
- **Pre-ship gates:** database tests prove, before each release, that a learner cannot read answers (BR-09), cannot read another course (BR-06), loses access after the end date (INV-4) and after a newer login (INV-1).

**Directory scaffold**
```
apps/
  learner/        PWA (src/platform/ holds device adapters, AD-13)
  admin/          admin website
packages/
  shared/         types, Supabase client, validation, analytics events
  lesson-view/    the one lesson screen, used by both apps (AD-26, E02 design)
supabase/
  migrations/     SQL schema, policies, functions
  functions/      Edge Functions (auth-login, admin-create-account, tts-generate)
  tests/          database tests
docs/
  operations.md   dashboard-only settings, transfer steps
```

**Core entities** (names and relationships only; columns belong to each epic)
```mermaid
erDiagram
  CENTER ||--o{ ACCOUNT : has
  CENTER ||--o{ COURSE : owns
  ACCOUNT ||--o{ DEVICE_SESSION : "logs in on"
  ACCOUNT ||--o{ ENROLLMENT : "enrolled in"
  COHORT ||--o{ ENROLLMENT : has
  COURSE ||--o{ COHORT : "studied by"
  COURSE ||--o{ LESSON : contains
  LESSON ||--o{ VIDEO : has
  LESSON ||--o{ VOCABULARY_ITEM : has
  LESSON ||--o{ QUESTION : has
  QUESTION ||--|| ANSWER_KEY : "graded by (hidden)"
  ACCOUNT ||--o{ QUIZ_ATTEMPT : makes
  ACCOUNT ||--o{ LESSON_COMPLETION : earns
  ACCOUNT ||--o{ AUDIT_LOG : "acted on"
```

## Contract index
| Contract | Status | Owning epic | Canonical path |
|---|---|---|---|
| Database schema, policies, SQL functions | Planned | E01 starts, each epic adds | `supabase/migrations/` |
| Generated database types | Planned | E01 | `packages/shared/src/db/types.ts` |
| Analytics event list | Planned | E01 starts, E05 completes | `packages/shared/src/analytics/events.ts` |
| Error codes | Planned | E01 | `packages/shared/src/errors.ts` |
| Lesson content shape (`get_lesson_content()`) and lesson view | Planned | E02; used by E03, E04 | [E02 design](../tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md#story-seam-contracts) |
| Lesson order, completion record (`course_lesson_states()`, `record_lesson_completion()`) and the `learner` input of the lesson view | Planned | E03; used by E04 | [E03 design](../tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md#story-seam-contracts) |
| Quiz attempt result (`submit_quiz()`) and progress numbers (`get_cohort_progress()`, `get_learner_progress()`) | Planned | E04; used by E05 | [E04 design](../tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md#story-seam-contracts) |
| Edge Function inputs and outputs | Planned | E01 (auth, accounts), E02 (TTS) | each epic's `arch-epic` folder |

## Capability map
| Epic | Capability | Lives in | Governed by |
|---|---|---|---|
| E01 Sign-in, accounts, cohorts | CAP-1, CAP-2 | learner app shell, admin shell, `auth-login`, `admin-create-account`, account and enrollment tables | AD-1–AD-6, AD-13–AD-18 (proof store builds, AD-13) |
| E02 Course content | CAP-3 | admin website, storage, `tts-generate` | AD-7, AD-8, AD-10 |
| E03 Learning in the app | CAP-4, CAP-5, CAP-6, CAP-7 | learner app player, word cards, lesson list, `mark_lesson_done`, unlock function | AD-5–AD-7, AD-9, AD-13 (second proof store build) |
| E04 Quizzes, progress, monitoring | CAP-6, CAP-7, CAP-8 | `submit_quiz`, cohort overview, Excel export | AD-9–AD-11 |
| E05 Product analytics | CAP-9 | `track()` wrapper, PostHog dashboards, admin analytics page | AD-11, AD-12; extra backups (operations) before real learners |

## Explicitly deferred decisions
| Deferred | Owner | Revisit when |
|---|---|---|
| Table columns, Edge Function payloads | Each epic's `arch-epic` | Epic inception |
| How analytics shows inside the admin website (embed or link) | E05 | E05 inception |
| Offline cache of audio and app shell | E03 | E03 inception |
| Adaptive video streaming (HLS) | Later | Playback errors above 5% or videos above 200 MB |
| Push reminders, self sign-up, payment, store build | Later | PRD "Later" triggers |
| In-app "Delete account" button and legal review of data deletion (AD-18) | Store work | Before store submission |
| Custom domain | Later | Official launch |
| Screen for creating centers; sharing courses between centers (OQ-C) | Later | A second center joins |

## Open questions
- **OQ-A — TTS voice:** closed 2026-12-22: Google, Mandarin (Taiwan) voice (Thành).
- **OQ-B — Video length:** typical minutes per video is not known yet; it depends on the lesson. Re-check video traffic cost after the first month of real use (PRD OQ-7). Thành and Dũng.
- **OQ-C — Shared courses between centers:** can one center's course be sold or shared to another center? Dũng. Needed before a second center joins.
- PRD OQ-2 closed 2026-12-22: pinyin only (Thành). PRD OQ-8 (launch date) stays open.
