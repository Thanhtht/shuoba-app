---
type: initiative
title: "ShuoBa v1"
okrs: [OKR-1, OKR-2, OKR-3, OKR-4, OKR-5, OKR-6]
sources:
  - docs/client-input/shuoba-brd-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/ux-system-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
risk: medium
---

# ShuoBa v1

## Description

ShuoBa v1 replaces Zalo video sharing at a Chinese-language training center with a learner phone app (PWA) and an admin website on one Supabase backend. Learners preparing for factory jobs in Taiwan review protected videos, Simplified Chinese vocabulary with zh-TW audio, and quizzes between in-person classes; the center controls access and follows progress. Inputs: [PRD](prd-shuoba-v1/prd-shuoba-v1.md), [architecture spine](arch-spine-shuoba-v1/arch-spine-shuoba-v1.md), [UX system](ux-system-shuoba-v1/ux-system-shuoba-v1.md), [client BRD](../../docs/client-input/shuoba-brd-v1.md).

## Outcome

Enrolled learners study their course's videos, vocabulary and quizzes on their own phones between classes, and the center sees who falls behind, with the client (Dũng) and Thành signing off all 19 BRD required functions (OKR-1).

## OKRs

Bands verbatim from the [PRD OKRs](prd-shuoba-v1/prd-shuoba-v1.md#okrs). Usage results are read after 1–2 months of real use.

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Children |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist walked with the client, at handover | E01–E05 |
| OKR-2 | Learners who log in and finish their first video within 7 days of getting an account | n/a | 60% | 80% | 95% | Analytics funnel, weekly | E01, E03, E05 |
| OKR-3 | Active learners who study at least once in a week | n/a | 40% | 60% | 80% | Analytics, weekly average over month 1–2 | E03, E05 |
| OKR-4 | Learners who complete at least 3 lessons in their first month | n/a | 40% | 65% | 85% | Progress records, end of month 1 | E04 |
| OKR-5 | Largest drop between two funnel steps (login → course → video → quiz → pass) | n/a | ≤ 40% | ≤ 25% | ≤ 10% | Analytics funnel, monthly | E04, E05 |
| OKR-6 | Learners who need an admin password reset in a month | n/a | ≤ 15% | ≤ 5% | ≤ 2% | Admin reset log, monthly | E01 |

Counter-metrics: median quiz attempts before 80% stays at 3 or fewer (guards OKR-4); video plays that fail to start stay under 5% (guards OKR-3).

## Capabilities

Verbatim from the [PRD Capabilities Matrix](prd-shuoba-v1/prd-shuoba-v1.md#capabilities-matrix).

| ID | Capability / Workstream | Owning Children | OKRs Moved |
| --- | --- | --- | --- |
| CAP-1 | Sign-in and accounts: login by username or phone, set password, one active device, account screen, install guide | E01 | OKR-1, OKR-2, OKR-6 |
| CAP-2 | Cohorts and access: cohorts, enrollments, access end dates, admin account management | E01 | OKR-1 |
| CAP-3 | Content authoring: courses, lessons, lesson notes, videos, vocabulary with generated audio, questions, preview, hide | E02 | OKR-1 |
| CAP-4 | Protected video and lesson view: signed links, watermark, in-app player, lesson notes | E03 | OKR-1, OKR-2, OKR-3 |
| CAP-5 | Vocabulary study: word cards with audio, flip-card review | E03 | OKR-3 |
| CAP-6 | Lessons in order: course list, lesson list, unlock rules | E03, E04 | OKR-2, OKR-4 |
| CAP-7 | Quizzes and completion: quiz, server grading, completion, progress | E03, E04 | OKR-4, OKR-5 |
| CAP-8 | Learning monitoring: cohort overview, learner detail, last study date, Excel export | E04 | OKR-1 |
| CAP-9 | Product analytics: event tracking, funnel and error dashboards | E05 | OKR-5 |

## Invariants

IDs verbatim from the [PRD Invariants](prd-shuoba-v1/prd-shuoba-v1.md#invariants); the server enforces every rule (AD-2). Architecture decisions AD-1..AD-18 in the [spine](arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind every epic.

- **BR-01 — Admin-only accounts:** The system shall let only an `admin` or `super_admin` create learner accounts.
- **BR-02 — Unique login names:** The system shall keep each username unique (case-insensitive), each phone number unique, and link each username to exactly one phone number.
- **BR-02a — Permanent username:** The system shall accept only usernames of 3–30 characters from `a-z 0-9 . _ -` and keep each username unchanged after creation.
- **INV-1 — One active device:** IF a learner logs in on a new device, THEN the system shall end the oldest sessions above the account's device limit (v1 value 1).
- **BR-03 — Password strength:** The system shall reject passwords shorter than 6 characters and generate 8-character one-time passwords without 0, O, 1 or l.
- **BR-04 — Set a personal password:** WHILE an account has a new or reset password, the system shall block every screen except set-password and reject the old password.
- **BR-05 — Hidden passwords:** The system shall never show a learner's password to an admin.
- **BR-06 — Course access:** The system shall show a learner only the content of courses the learner holds an active enrollment in.
- **INV-4 — Access end date:** IF an enrollment's access end date has passed (end of day, UTC+7), THEN the system shall block that course and keep the learner's records.
- **BR-07 — Private video:** The system shall store videos privately and give a viewer only a signed link that expires after 3 hours.
- **INV-2 — Video watermark:** The learner app shall show the viewer's username over every video while it plays, including full screen.
- **BR-08 — Video types and size:** The system shall reject a video that is not MP4 or exceeds the plan's size limit (50 MB free, 200 MB Pro).
- **BR-09 — Server grading:** The server shall grade every quiz from answers stored apart and reveal correct answers to the learner only after submission.
- **BR-10 — Scoring:** The system shall score a quiz as correct answers divided by total questions and keep every attempt.
- **BR-11 — Completion:** WHEN a learner scores 80% or more, or taps "Done" on a lesson without a quiz, the system shall mark the lesson complete permanently.
- **BR-12 — Course progress:** The system shall show course progress as completed published lessons divided by all published lessons in the course.
- **BR-13 — No hard delete of learning data:** IF a course, cohort or learner has learning records, THEN the system shall refuse to delete it.
- **BR-14 — Lessons in order:** The system shall open a course's first lesson and open the next lesson WHEN the learner completes one.
- **BR-14a — Inserted lessons:** IF an inserted lesson is the learner's next lesson, THEN the system shall lock later uncompleted lessons until the learner completes it.
- **INV-3 — Learners only in the learner app:** The learner app shall contain no admin functions.

## Done when

- The client and Thành walk the BRD acceptance checklist and pass 19 / 19 required functions (OKR-1 Passable or better).
- Database tests prove before each release that a learner cannot read answers (BR-09), another course (BR-06), an expired course (INV-4), or data after a newer login (INV-1).
- Test Android and iOS builds of the learner app made with Capacitor succeed at the end of E01 and of E03 (AD-13).
- The admin website shows real counts for the funnel login → course → video → quiz → pass (OKR-5 measurable).
- Production runs on Supabase Pro with weekly off-site database backups before the first real cohort.
- After 1–2 months of real use, OKR-2 to OKR-6 are read against their Passable bands.

## Boundaries

- Non-goal: any payment or money feature in v1 (room left by AD-14).
- Non-goal: admin functions inside the learner app (INV-3).
- Non-goal: attendance tracking for in-person classes.
- Non-goal (later): native store apps, self sign-up, push reminders, self-service password recovery, leaderboard, certificates, offline video, pronunciation scoring, chat, dark mode, screens for creating centers.
- Touch point: Supabase (database, auth, storage, Edge Functions) — whole backend; owner: E01 sets it up.
- Touch point: Netlify — hosts both apps; owner: E01.
- Touch point: Google Cloud Text-to-Speech — zh-TW audio for vocabulary; owner: E02.
- Touch point: PostHog — product events and dashboards; owner: E05 (event list starts in E01).
- Touch point: Zalo — admin sends login details by hand; outside the system.

## References

- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, sections Capabilities Matrix, Epic map, Invariants
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, sections Invariants and decisions, Consistency conventions, Stack
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/ux-system-shuoba-v1.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
- client input — docs/client-input/shuoba-brd-v1.md

## Notes

- Decision: 2026-12-17 — Roles are `learner`, `admin` (one per teacher) and `super_admin` (also manages admin accounts); changes PRD BR-01 "one admin role" (arch spine, accepted by Dũng).
- Decision: 2026-12-17 — Data carries `center_id` from day one; v1 runs one center (AD-17).
- Decision: 2026-12-17 — Account deletion anonymizes the account and keeps learning records (AD-18).
- Decision: 2026-12-17 — PRD OQ-3 closed: Google Cloud TTS (zh-TW) and PostHog (AD-8, AD-12). PRD OQ-4 closed: Capacitor wraps the learner app later (AD-13).
- Decision: 2026-12-18 — Locked lessons can be tapped and show a hint; the server still blocks their content (UX system; changes BRD "cannot be tapped").
- Decision: 2026-12-18 — PRD OQ-6 closed: learners see a warning 7 days before their access end date (UX system).
- Decision: 2026-12-22 — PRD OQ-2 / UX-OQ-2 closed: vocabulary and quizzes show pinyin only, no zhuyin (Thành).
- Decision: 2026-12-22 — PRD OQ-5 / UX-OQ-3 closed: lesson notes hold bold, small headings, lists and images (Thành).
- Decision: 2026-12-22 — Arch OQ-A closed: Google Cloud TTS with a Mandarin (Taiwan) voice (Thành).
- Decision: 2026-12-22 — Chinese text uses Simplified characters, not Traditional (Dũng, reported by Thành). Existing mockups may still show Traditional sample text.
- Decision: 2026-12-22 — Lessons are Draft, Published or Hidden. Learners see only published lessons. Draft and hidden lessons do not count in progress and do not block the next lesson; binds E03 and E04 (Thành).
- Decision: 2026-12-22 — Hiding a course stops new Lớp only; learners already enrolled keep access until their end date (Thành).
- Decision: 2026-12-22 — UX-OQ-5 closed: Dũng reviewed the mockups (reported by Thành; no change request was passed on).
- Decision: 2026-12-23 — "Đã học xong" (lessons without a quiz), completion records, unlock order and course progress are built in E03; quizzes stay in E04 (Thành).
- Open question: Real web address for Zalo links and the install guide (UX-OQ-4) — owner Thành; needed before the first deploy.
- Open question: Launch date and starting learner count (PRD OQ-8) — owner Thành with Dũng.
- Open question: Video length and volume (PRD OQ-7 / arch OQ-B) — owner Thành and Dũng; review after the first month of real use.
- Parked: "Lớp" as the admin name for a cohort (UX-OQ-1); sharing courses between centers (arch OQ-C).
