---
title: "ShuoBa v1 — Initiative PRD"
template: prd
label: "Initiative PRD"
version: 1.8.0
status: final
created: "2026-12-16"
updated: "2026-12-25"
sources:
  - docs/client-input/shuoba-brd-v1.md
  - docs/client-input/shuoba-brd-v1-process-flow.png
  - docs/client-input/shuoba-logo.png
---

# ShuoBa v1 — Initiative PRD

## Table of Contents
- [Problem and users](#problem-and-users)
- [OKRs](#okrs)
- [Scope and non-goals](#scope-and-non-goals)
- [Invariants](#invariants)
- [Shared nouns and seams](#shared-nouns-and-seams)
- [Journeys](#journeys)
- [Capabilities Matrix](#capabilities-matrix)
- [Epic map](#epic-map)
- [Deferred decisions and risks](#deferred-decisions-and-risks)

## Problem and users
Readers: builders, architects and coding agents who slice ShuoBa v1 into epics. Builds on the client BRD v1 ([shuoba-brd-v1.md](../../../docs/client-input/shuoba-brd-v1.md)) and its process flow; BRD ids (HV-, QT-, BR-, S/A screens) are kept.

**Problem.** A Chinese-language training center prepares Vietnamese workers for factory jobs in Taiwan under labor-export programs. Learners therefore study Taiwanese Mandarin; the course writes it in Simplified Chinese characters (Dũng, 2026-12-22). Classes run in person. Between classes, learners need to review lecture and workplace-situation videos and vocabulary. Today the center can only share videos in Zalo groups, which causes three problems:
- Videos leave the center: anyone in a group can forward or download them.
- With many videos, learners cannot find the one they need again.
- The center cannot see how many learners study, or how far each one has got.

**What this is.** ShuoBa (说吧) has two parts that share one backend:
- A **learner app** for phones (PWA in v1; native apps on the App Store and Google Play later). Learners watch their course's videos in order, study vocabulary with pronunciation and take short quizzes. Only learners use it.
- An **admin website (CMS)** for computers. The center manages courses, content and accounts there, follows each learner's study, and reads product analytics. This replaces the BRD's "admin pages inside the same app".

**Who it serves.**
- **Learner:** a worker who is in, or preparing for, a factory job abroad; enrolled in a class at the center. Ages vary widely; many use low-cost Android phones. Job: review lessons between classes and arrive ready for the workplace.
- **Admin:** the center owner or a teacher, working on a computer in the admin website. Job: publish content once, control who sees it, and follow up with learners who fall behind.
- **Non-users in v1:** anyone not enrolled at the center. Accounts come only from the admin (BR-01).

**Business model.** v1 is free for learners enrolled in a class. Later, the center plans to sell the learner app on its own as a native app on the App Store and Google Play, with self sign-up and payment. v1 does not build those features, but its design shall leave room for them (see Scope and non-goals).

## OKRs
Judge of the release: the client, Dũng Khuất Tuấn, accepts or rejects it. Usage key results are read after 1–2 months of real use. Bands proposed by John and confirmed by Thành on 2026-12-17. Thành expects the client to care most about the funnel (OKR-5).

**O1 — Client accepts v1.** The client signs off the release against the BRD acceptance criteria.

| ID | Measure | Today | Passable | Good | Excellent | How measured, when | Epics |
|---|---|---|---|---|---|---|---|
| OKR-1 | **Client acceptance:** BRD "required" functions that pass their acceptance criteria in the client's review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all "should have" functions | Acceptance checklist walked with the client, at handover | All |

**O2 — Learners use the app between classes.**

| ID | Measure | Today | Passable | Good | Excellent | How measured, when | Epics |
|---|---|---|---|---|---|---|---|
| OKR-2 | **Activation:** learners who log in and finish their first video within 7 days of getting an account | n/a | 60% | 80% | 95% | Analytics funnel, weekly | E01, E03, E05 |
| OKR-3 | **Weekly use:** learners with an active account who study at least once in a week | n/a | 40% | 60% | 80% | Analytics, weekly average over month 1–2 | E03, E05 |
| OKR-4 | **Lesson completion:** learners who complete at least 3 lessons in their first month | n/a | 40% | 65% | 85% | Progress records, end of month 1 | E04 |

**O3 — Learners do not get stuck.**

| ID | Measure | Today | Passable | Good | Excellent | How measured, when | Epics |
|---|---|---|---|---|---|---|---|
| OKR-5 | **Funnel drop-off:** the largest drop between two steps of the main funnel (login → course → video → quiz → pass) | n/a | ≤ 40% | ≤ 25% | ≤ 10% | Analytics funnel, monthly | E04, E05 |
| OKR-6 | **Password help:** learners who need an admin password reset in a month | n/a | ≤ 15% | ≤ 5% | ≤ 2% | Admin reset log, monthly | E01 |

**Counter-metrics.**
- **Attempts to pass** keeps OKR-4 honest: median quiz attempts before a learner reaches 80% stays at 3 or fewer, so completion does not come from guessing (retakes are unlimited, HV-09).
- **Video playback errors** keeps OKR-3 honest: share of video plays that fail to start stays under 5%.

## Scope and non-goals
**In v1**
- Everything the BRD marks in scope (HV-01..HV-11, QT-01..QT-11, BR-01..BR-14), except where this section changes it.
- **Learner app** on phones as a PWA: learners only.
- **Admin website (CMS)** for computers: all QT functions, a learning overview of all learners (progress and last study date), and product analytics (funnel, active users, drop-off points, errors).
- **Video watermark:** the player overlays the viewer's username on every video.
- **Taiwan content:** vocabulary in Simplified Chinese characters with pinyin (Dũng, 2026-12-22; was Traditional); pronunciation in a Taiwanese Mandarin (zh-TW) voice.
- **Pre-generated pronunciation audio:** when an admin saves vocabulary, the system creates one zh-TW audio file per word with a cloud text-to-speech service. Every phone plays the same file, so no phone needs a built-in Chinese voice. Cost is within the provider's free monthly allowance at v1 volumes.
- **Cohorts:** a course is content, the same for every learner. A cohort is a group of learners who enrolled in the same intake and study one course. Admins follow progress by cohort. Courses are never duplicated per cohort.
- **Login by username or phone number:** each learner has one permanent username and one phone number, linked one to one. Learners log in with either. The username never changes; the learner can change the phone number in the app (for example, after moving to Taiwan). v1 sends no SMS. This also prepares phone sign-up and recovery for the store version.
- **Lesson notes:** each lesson has a "Notes" tab with text written by the teacher (sentence patterns, grammar, tips), optionally with images. Learners read it in the app.
- **Progress export:** the admin website exports learner progress to Excel.
- **Vocabulary review (should have):** learners review flip cards from lessons they have opened, shuffled across lessons. [ASSUMPTION: should-have priority, simple version without spaced repetition]

**Later** (what brings each in)
- Native apps on the App Store and Google Play, with self sign-up and payment: the center decides to sell the app on its own. v1 design leaves room for these.
- Push reminders to study: weekly use (OKR-3) stays below Passable.
- Learner self-service password recovery: learners get a verified contact channel (see open questions).
- Leaderboard: the center wants competition between learners; deferred because it can discourage slow learners.
- Course completion certificate: the app is sold on its own.
- Offline video download, pronunciation scoring, chat with teachers: as in the BRD.

**Never** (in this initiative)
- Any payment or money feature in v1.
- Admin functions inside the learner app.
- Attendance tracking for in-person classes.

**Changes from the client BRD** (for the client to confirm)

| BRD says | PRD says | Why |
|---|---|---|
| Admin pages inside the same app, on phone or computer | Separate admin website for computers | Thành: the phone app is for learners only; monitoring and analytics live in the CMS |
| "Chinese characters" | Simplified Chinese characters (decided 2026-12-22, was Traditional), zh-TW voice | Dũng chose the script; the voice matches the accent learners hear in Taiwan |
| Saving vocabulary replaces the whole list (QT-04) | The teacher chooses "add to the end" or "replace all" | Adding three words must not risk the whole list (Thành, 2026-12-22) |
| Lessons are visible once created | A lesson is a draft until the teacher publishes it | Learners never meet a half-written lesson (Thành, 2026-12-22) |
| No watermark | Username watermark on videos | Deters screen-recorded sharing, the main reason to leave Zalo |
| Device text-to-speech | Pre-generated zh-TW audio files | Many low-cost Android phones have no Chinese voice |
| Courses only | Courses (content) plus cohorts (learner groups) | Teachers follow learners by intake |
| Login by username only, no email | Login by username or phone number (1:1, username permanent) | Easier to remember; prepares phone sign-up later |
| Many devices at once (BR-02) | One device at a time, limit configurable per account | Stops account sharing; later paid plans can allow more |
| Courses have no time limit (BR-06) | Access ends on an end date per enrollment, default = cohort end, admin can extend | No manual follow-up for admins; supports extensions and later paid plans |
| Deleting a course deletes its data (BR-13) | Hide or close; no hard delete once learning records exist | A shared course holds every cohort's history |
| Inserting a lesson locks later lessons (BR-14) | Locks only when the inserted lesson is the learner's next lesson | Learners keep access to lessons they finished |
| Quiz shows right and wrong answers (HV-09) | Plus an optional explanation per question; retakes shuffle questions and answers | Learners understand the answer instead of remembering its position (Thành, 2026-12-25) |
| — | Progress export to Excel; vocabulary review cards; lesson notes tab | Thành's additions |
| Progress per learner (QT-09) | Plus an overview of all learners with last study date, and product analytics | The center must see who falls behind; the client cares most about the funnel |

## Invariants
Every epic inherits these rules. The server enforces each rule, so a modified app cannot bypass it (BRD section 5). BRD rule ids stay; a rule this PRD changes is marked *Changed*.

- **BR-01 — Admin-only accounts:** The system shall let only an admin create learner accounts. v1 has one admin role.
- **BR-02 — Unique login names:** The system shall keep each username unique, case-insensitive. The system shall keep each phone number unique. *Changed:* each username links to exactly one phone number.
- **BR-02a — Permanent username:** The system shall accept usernames of 3–30 unaccented letters, digits, `.`, `_` or `-`. The system shall not let anyone change a username after creation.
- **INV-1 — One active device:** IF a learner logs in on a new device, THEN the system shall end the session on the oldest device above the account's device limit. *Changed from "many devices at once".* The device limit is a per-account setting; the v1 value is 1.
- **BR-03 — Password strength:** The system shall reject passwords shorter than 6 characters. Generated one-time passwords have 8 characters without 0, O, 1 or l.
- **BR-04 — Set a personal password:** WHILE an account has a new or reset password, the system shall block every screen except the set-password screen. The system shall reject a new password that equals the old one.
- **BR-05 — Hidden passwords:** The system shall never show a learner's password to an admin.
- **BR-06 — Course access:** The system shall show a learner only the content of courses the learner is enrolled in. IF an admin removes an enrollment, THEN the system shall block that course at once.
- **INV-4 — Access end date:** *Changed from "no time limit":* each enrollment has an access end date, by default the cohort's end date. An admin can change the date for one learner. IF the access end date has passed, THEN the system shall block that course for the learner. The system shall keep the learner's records.
- **BR-07 — Private video:** The system shall store videos privately. The system shall give a viewer only a signed link that expires after 3 hours.
- **INV-2 — Video watermark:** The learner app shall show the viewer's username over every video while the video plays.
- **BR-08 — Video types and size:** Each video belongs to one lesson and is a lecture or a situation video. The system shall reject video files over 50 MB on the free plan.
- **BR-09 — Server grading:** The system shall store correct answers apart from questions. The server shall grade every quiz. The learner app shall show correct answers only after submission.
- **BR-10 — Scoring:** The system shall score a quiz as correct answers divided by total questions. The system shall keep every attempt. Lists show the best score.
- **BR-11 — Completion:** WHEN a learner scores 80% or more on a lesson's quiz, the system shall mark the lesson complete. For a lesson without a quiz, the learner taps "Done". The system shall not let a learner undo completion.
- **BR-12 — Course progress:** The system shall show course progress as completed published lessons divided by all published lessons in the course. *Clarified 2026-12-22:* draft and hidden lessons do not count.
- **BR-13 — No hard delete of learning data:** *Changed:* IF a course, cohort or learner has learning records, THEN the system shall refuse to delete it. An admin hides or closes it instead. Every hide, close or delete needs confirmation.
- **BR-14 — Lessons in order:** The system shall always open the first lesson of a course. WHEN a learner completes a lesson, the system shall open the next lesson. Admins see every lesson.
- **BR-14a — Inserted lessons:** *Changed:* IF an admin inserts a lesson before a lesson the learner completed, THEN the system shall keep the learner's lessons open. IF the inserted lesson is the learner's next lesson, THEN the system shall lock later lessons until the learner completes it.
- **INV-3 — Learners only in the learner app:** The learner app shall contain no admin functions.

## Shared nouns and seams
| Noun | What it is | Major states | Record held by |
|---|---|---|---|
| **Account** | A learner or admin login: full name, permanent username, phone number (learners), role, device limit | New (must change password) → Active; Password reset → must change password | Backend database |
| **Course** | Reusable learning content: name, description, order | Active ↔ Hidden (2026-12-22; no draft) | Backend database |
| **Lesson** | Ordered unit inside a course | Draft → Published ↔ Hidden (2026-12-22) | Backend database |
| **Video** | Lecture or situation video of a lesson | Uploading → Ready | Private file storage |
| **Vocabulary item** | Simplified character, pinyin, Vietnamese meaning, pronunciation audio file | Audio pending → Ready | Database + file storage |
| **Question** | 2–4 answers, one correct (stored apart), optional explanation | — | Backend database |
| **Cohort** | Learners who enrolled in the same intake for one course; has an end date | Open → Ended | Backend database |
| **Enrollment** | One learner in one cohort; gives access to the cohort's course until its access end date. A learner can hold several enrollments at once, in different courses | Active → Expired / Removed | Backend database |
| **Quiz attempt** | One submission: correct count, total, time | — | Backend database |
| **Lesson completion** | Learner finished a lesson, with date | — (cannot be undone) | Backend database |
| **Device session** | A logged-in device of an account | Active → Ended by newer login or logout | Backend auth |
| **Analytics event** | A tracked learner action or error (screen view, video start, quiz submit, failure) | — | Analytics service |

```mermaid
erDiagram
  COURSE ||--o{ LESSON : contains
  LESSON ||--o{ VIDEO : has
  LESSON ||--o{ VOCABULARY_ITEM : has
  LESSON ||--o{ QUESTION : has
  COURSE ||--o{ COHORT : "studied by"
  COHORT ||--o{ ENROLLMENT : has
  ACCOUNT ||--o{ ENROLLMENT : "enrolled in"
  ACCOUNT ||--o{ QUIZ_ATTEMPT : makes
  ACCOUNT ||--o{ LESSON_COMPLETION : earns
  ACCOUNT ||--o{ DEVICE_SESSION : "logs in on"
```

The BRD's "course assignment" (QT-07) becomes enrollment in a cohort.

**Seams** (systems outside this work)

| System | What crosses | Owner of the other side |
|---|---|---|
| Supabase (database, auth, file storage) | All records, logins, videos, audio files | Supabase; Thành's account during build and pilot, transferred to the client's account at official launch |
| Netlify (hosting) | Learner app and admin website files | Netlify; Thành's account until launch, then transferred to the client; free domain in v1 |
| Cloud text-to-speech service | Vocabulary text out, zh-TW audio file back | Provider chosen in architecture |
| Product analytics service | Analytics events from the learner app; funnels and dashboards shown to admins | Provider chosen in architecture |
| Zalo (manual) | Admin sends login details to learners by hand | Outside the system |

```mermaid
flowchart LR
  LA[Learner app] -->|login, progress, quiz| BE[(Supabase)]
  AW[Admin website] -->|content, accounts, cohorts| BE
  BE -->|signed video links, audio| LA
  AW -->|vocabulary text| TTS[Text-to-speech] -->|audio files| BE
  LA -->|events| AN[Analytics] -->|funnels, dashboards| AW
  AW -.->|login details by hand| Z[Zalo]
```

## Journeys
- **UJ-1 — First day of a new learner.** Starts: the learner has enrolled at the center. Gets: the first lesson done.
  Admin creates the account in a cohort → admin sends login details by Zalo → learner opens the link and installs the app on the home screen → logs in with username or phone and the one-time password from the admin → sets a personal password → sees the courses → watches lesson 1 videos → studies vocabulary with audio → takes the quiz → passes with 80% or more → lesson 2 opens.
- **UJ-2 — Review between classes.** Starts: a learner with an active session opens the app at home. Gets: the next lesson unlocked and words reviewed.
  Opens the course where it stopped → watches the next lesson → fails the quiz → reviews the video and words → retakes and passes → reviews flip cards shuffled across lessons.
- **UJ-3 — Admin prepares a course.** Starts: an admin at a computer has videos and a word list. Gets: a course ready for cohorts.
  In the admin website, creates the course and its lessons → uploads lecture and situation videos → pastes the word list (audio files generate) → writes quiz questions → previews lessons as a learner.
- **UJ-4 — Admin runs a cohort.** Starts: a new intake enrolls. Gets: the teacher knows who falls behind.
  Creates the cohort with its end date → creates or enrolls learners → follows the cohort overview (progress, last study date) → reminds slow learners in class → exports progress to Excel → extends access for one learner when needed.
- **UJ-5 — Admin finds where learners get stuck.** Starts: the client asks how the app performs. Gets: the funnel step with the largest drop.
  Opens analytics in the admin website → reads the funnel (login → course → video → quiz → pass) → reads active users and errors → decides what to fix.
- **UJ-6 — Learner moves to Taiwan.** Starts: the learner has a new phone and a Taiwanese number. Gets: study continues on the new phone.
  Logs in on the new phone with the username or the old phone number (still valid) → the old device's session ends because only one device is active (INV-1) → changes the phone number in Account when ready → continues studying until the access end date. The system cannot detect a number change, so the old number stays a valid login until the learner changes it.

## Capabilities Matrix
| ID | Capability | Owning Epics | OKRs Moved |
|---|---|---|---|
| CAP-1 | **Sign-in and accounts:** login by username or phone, set password, one active device, account screen, install guide | E01 | OKR-1, OKR-2, OKR-6 |
| CAP-2 | **Cohorts and access:** cohorts, enrollments, access end dates, admin account management | E01 | OKR-1 |
| CAP-3 | **Content authoring:** courses, lessons, lesson notes, videos, vocabulary with generated audio, questions, preview, hide | E02 | OKR-1 |
| CAP-4 | **Protected video and lesson view:** signed links, watermark, in-app player, lesson notes | E03 | OKR-1, OKR-2, OKR-3 |
| CAP-5 | **Vocabulary study:** word cards with audio, flip-card review | E03 | OKR-3 |
| CAP-6 | **Lessons in order:** course list, lesson list, unlock rules | E03, E04 | OKR-2, OKR-4 |
| CAP-7 | **Quizzes and completion:** quiz, server grading, completion, progress | E03, E04 | OKR-4, OKR-5 |
| CAP-8 | **Learning monitoring:** cohort overview, learner detail, last study date, Excel export | E04 | OKR-1 |
| CAP-9 | **Product analytics:** event tracking, funnel and error dashboards | E05 | OKR-5 |

## Epic map
### E01: Sign-in, accounts and cohorts
Owns CAP-1, CAP-2. Delivers the learner app shell (PWA, install guide) and the admin website shell, with login and account management. Admins create cohorts, accounts and enrollments; learners log in and set a password. Done when: an admin enrolls a learner, and the learner logs in on a phone and sees the enrolled course names. Moves OKR-1, OKR-2, OKR-6. Needs nothing from other epics.

### E02: Course content in the admin website
Owns CAP-3. Admins build courses: lessons, notes, videos, vocabulary with generated zh-TW audio, quiz questions, preview as learner, hide. Done when: an admin builds a full lesson and previews it. Moves OKR-1. Needs E01 (admin login).

### E03: Learning in the app
Owns CAP-4, CAP-5, part of CAP-6 and, since 2026-12-23, the part of CAP-7 that marks a lesson without a quiz as done and shows course progress. Learners open their courses, follow lessons in order, watch watermarked videos, read lesson notes, study word cards with audio and review flip cards. Done when: a learner watches a video and hears a word on a low-cost Android phone. Moves OKR-2, OKR-3. Needs E01 (enrollments) and E02 (content).

### E04: Quizzes, progress and monitoring
Owns CAP-8 and the rest of CAP-6 and CAP-7 (quizzes). Learners take quizzes; passing at 80% completes the lesson and opens the next. Admins follow cohorts, learner detail and export to Excel. Done when: a learner passes a quiz, lesson 2 opens, and the admin sees it in the cohort overview. Moves OKR-1, OKR-4. Needs E03 (lessons).

### E05: Product analytics
Owns CAP-9. Tracks learner events and shows the funnel, active users and errors in the admin website. Done when: the funnel login → course → video → quiz → pass shows real counts. Moves OKR-5. Needs E01–E04 screens to instrument; tracking hooks start in E01.

**First epic: E01**, because every other epic needs login, accounts and enrollments. Split and order confirmed by Thành on 2026-12-17.

## Deferred decisions and risks
No launch date or learner count is set yet (Thành, 2026-12-17), so this PRD has no dated gates.

| ID | Decision or question | Owner | Needed by |
|---|---|---|---|
| OQ-1 | **Client sign-off on BRD changes:** the client confirms the "Changes from the client BRD" table. **Resolved 2026-12-17:** Dũng accepted the table (reported by Thành) | Thành with the client | Before E01 build starts |
| OQ-2 | **Romanization:** pinyin only, or also zhuyin (ㄅㄆㄇ) as used in Taiwan. **Resolved 2026-12-22:** pinyin only (Thành) | Client | Before E02 |
| OQ-3 | **Providers:** text-to-speech and product analytics services | Architecture (Winston) | Before E02 and E05 |
| OQ-4 | **Native app path:** how the PWA becomes App Store and Google Play apps | Architecture (Winston) | Before store work; v1 design must not block it |
| OQ-5 | **Lesson notes format:** plain text, rich text, images. **Resolved 2026-12-22:** bold, small headings, lists and images (Thành) | E02 | E02 inception |
| OQ-6 | **Access expiry notice:** whether learners see a warning before their access end date | E04 | E04 inception |
| OQ-7 | **Video volume:** hours of video in year one (BRD decision 6) | Client | Review after 1–2 months of real use |
| OQ-8 | **Launch date and starting learner count** | Thành with the client | Before planning E01 delivery |

**Risks to the whole**

| Risk | What is being done |
|---|---|
| **Free-plan limits:** Supabase free has 1 GB storage (about 25–50 videos at 20–40 MB) and 5 GB bandwidth a month (about 150 video plays). One real cohort can exceed it. | Use the free plan only for build and internal tests; move to Pro (about 25 USD/month, BRD section 7) before real learners. |
| **Free project pauses** after 1 week without use. | Same as above; Pro does not pause. |
| **iPhone full screen can hide the watermark:** Safari's own full-screen video player can cover page overlays (INV-2). | Saved for E03: the player keeps the watermark in full screen or uses its own full-screen mode. |
| **Screen recording cannot be blocked** in a web app (BRD section 7). | Watermark (INV-2) and 3-hour signed links (BR-07) deter sharing. |
| **Client may reject PRD changes** to the BRD. | Closed: Dũng accepted the changes on 2026-12-17 (OQ-1). |
| **App store fees and ownership:** Apple and Google take 15–30% of in-app sales; moving apps between developer accounts is hard. | When store work starts, open the developer accounts in the center's name and price plans with the fees included. |
| **Account ownership transfer:** Supabase and Netlify start on Thành's account. | Transfer both projects to the client's account at official launch (both services support project transfer). |
