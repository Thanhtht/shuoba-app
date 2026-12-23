---
title: "E03 Learning in the app — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: final
created: "2026-12-24"
updated: "2026-12-24"
sources:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
---

# E03 Learning in the app — Epic Technical Design

## Table of Contents
- [Context and inherited spine](#context-and-inherited-spine) — owned capabilities, invariants, binding decisions
- [Codebase grounding](#codebase-grounding) — what exists, and what must change
- [Story seam contracts](#story-seam-contracts) — SQL functions, lesson view inputs, events
- [Data schema and migrations](#data-schema-and-migrations) — completion table, unlock rule, migration order
- [Component and state flows](#component-and-state-flows) — completion, video, full screen, offline start, word review
- [Invariants and decisions](#invariants-and-decisions) — AD-35..AD-42
- [Stack](#stack) — no new package
- [Spine impact and deferred](#spine-impact-and-deferred) — changes elsewhere, notes for the quiz epic
- [Open questions](#open-questions) — phone checks

## Context and inherited spine
Readers: builders and coding agents who build the three stories of the [Learning in the app epic](../epic-learning-in-the-app.md), and later the quiz epic. This document fixes what more than one story, or the quiz epic, depends on.

**Owns:** learning content (CAP-4, CAP-5) and the no-quiz part of completion and progress (CAP-6, CAP-7). **Driving requirements:** E03-REQ-01..E03-REQ-60 in the [epic Requirements](../epic-learning-in-the-app.md#requirements).

**Target OKRs:** BRD acceptance (OKR-1), first video finished within 7 days (OKR-2), weekly study (OKR-3).

**Invariants:** course access (BR-06, INV-4), one active device (INV-1), private video with 3-hour links (BR-07), watermark (INV-2), permanent completion (BR-11), course progress (BR-12), lessons in order (BR-14, BR-14a), learners only in the learner app (INV-3).

**Binding parent decisions** from the [arch spine](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions): sessions checked on every request (AD-5), one course access helper (AD-6), private MP4 and own player (AD-7), completion and unlock written only by the database (AD-9), no hard delete (AD-10), learning data stays in the database (AD-11), one `track()` wrapper (AD-12), device code behind adapters (AD-13), `center_id` on every record (AD-17).

From the [E02 design](../../epic-course-content/arch-epic-course-content/arch-epic-course-content.md#invariants-and-decisions): one shared lesson view (AD-26), one rule decides who reads a lesson (AD-27), files are never overwritten (AD-31).

## Codebase grounding
Inspected in the repo on 2026-12-24 (`main` at PR #50).

| Existing part | What E03 builds on or changes |
|---|---|
| `can_read_lesson()` (`20261222000009_course_content_lessons_notes.sql`) | Every content policy and file policy calls it. The learner branch has no unlock order yet |
| `get_lesson_content()` (`20261222000012_course_content_questions.sql`) | Used as it is; a locked lesson gets its own error code |
| `get_my_courses()` (`20261221000008_manage_learners.sql`) | Has no progress and no enrollment date. New result columns need a drop and a new create, with the same grants |
| `list_course_lessons()` | For admins only. Learners get their own function |
| `packages/lesson-view` | Shows questions before notes; E03 puts notes first. `VideoPlayer` already has own controls on the browser's `<video>` element, with no player library |
| `VideoPlayer` full screen | Calls `requestFullscreen()` only, so the button does nothing on an iPhone |
| `AuthProvider`, `restoreSession()` (`apps/learner`) | IF the account check fails for any reason, THEN the app shows the login screen. A learner who opens the app without network therefore sees the login screen, which breaks E03-REQ-32 |
| `vite-plugin-pwa` setup | Already stores the app files on the phone. The manifest sets `orientation: portrait` |
| TanStack Query defaults | A query waits while the phone is offline, so a screen would show its loading shape without end |
| `apps/learner/src/platform/` | `storage.ts` and `fullscreen.ts` adapters exist |
| `packages/shared/src/analytics/events.ts` | Holds `login_succeeded` only |
| iOS test build in CI | Four runs on 2026-12-22 and 2026-12-23 ended as cancelled after 15 minutes with no step started. Inferred cause: no macOS machine was free. The next run passed |

Tests: Vitest for units and components, pgTAP in `supabase/tests/database/`, Playwright end to end.

## Story seam contracts
**SQL functions called by the learner app**

| Function | Story | Returns | Error codes |
|---|---|---|---|
| `get_my_courses()` (extended) | 1 | Adds `lessons_done`, `lessons_total`, `enrolled_at`; expired courses keep their progress | As today |
| `get_course_lessons(course_id)` | 1 | Published lessons in order: `lesson_id`, `lesson_number`, `name`, `short_description`, `state` (`done`, `open`, `locked`), `is_next`, `first_hanzi` (next lesson only) | `NOT_FOUND` without course access |
| `get_lesson_content(lesson_id)` (extended) | 1 | Unchanged shape | adds `LESSON_LOCKED` |
| `mark_lesson_done(lesson_id)` | 1 | `completed_at`; a second call returns the first date | `LESSON_LOCKED`, `LESSON_HAS_QUESTIONS`, `NOT_FOUND`, `FORBIDDEN` for admins |
| `get_review_words(course_id)` | 3 | All words of the open lessons: `id`, `hanzi`, `pinyin`, `meaning`, `audio_status`, `audio_path` | `NOT_FOUND` without course access |

All functions raise `SESSION_ENDED` or `ACCOUNT_LOCKED` first, as the existing ones do. The app reports these two codes to `AuthProvider` for reads, for writes and for file links.

**`is_next`** marks the lesson after the furthest completed one. IF no lesson follows it, THEN `is_next` marks the first uncompleted lesson. WHEN all lessons are done, no row has `is_next`. The "Học tiếp" card and the highlighted row read only this field.

**Internal SQL functions** (no app role may call them; the quiz epic reuses both)

| Function | Does |
|---|---|
| `course_lesson_states(account_id, course_id)` | The only code that computes lesson number, completion, open, locked and next |
| `record_lesson_completion(account_id, lesson_id)` | The only code that inserts a completion; does nothing when one exists |

**Lesson view inputs.** `LessonView` gets one optional input, `learner`. WHEN the input is absent, the view is the teacher's preview: no username, no saved position, no done button.

| Field of `learner` | Use | Story |
|---|---|---|
| `completed`, `hasNextLesson` | Choose between "Đã học xong" and "Bài tiếp theo" | 1 |
| `onMarkDone()`, `onNextLesson()`, `onClose()` | Actions run by the app | 1 |
| `finishedSteps`, `onStepFinished(step)` | Step ticks, stored by the app | 1 |
| `username` | Watermark text | 2 |
| `getPosition(videoId)`, `savePosition(videoId, seconds)` | Resume | 2 |
| `fullscreen` | Full-screen adapter of the app | 2 |
| `onVideoEvent(type, videoId)` | `started`, `finished`, `failed` | 2 |

**File links.** `getFileUrl(bucket, path, { fresh })` returns a link valid 10,800 seconds. The learner app keeps a link in memory and reuses it for up to 2 hours 50 minutes. Repeated words then play from the phone's own cache. `fresh: true` always asks the server again.

**Analytics events** (story 1 adds the first three, story 2 the video events, story 3 the last)

| Event | Properties | Sent |
|---|---|---|
| `course_opened` | `account_id`, `course_id` | The course page of a course appears for the first time after app start or after a switch |
| `lesson_opened` | `account_id`, `lesson_id` | Lesson content appears |
| `lesson_completed` | `account_id`, `lesson_id` | The server confirms a new completion |
| `video_started` | `account_id`, `lesson_id`, `video_id` | First play after the part opens |
| `video_finished` | `account_id`, `lesson_id`, `video_id` | The part reaches its end |
| `video_failed` | `account_id`, `lesson_id`, `video_id` | "Không phát được video." appears |
| `review_round_finished` | `account_id`, `course_id` | The end of a round appears |

"Account id only" in the requirements means that the account id is the only data about the person (AD-12). Content ids are allowed; the funnel by lesson needs them.

## Data schema and migrations
```mermaid
erDiagram
  accounts ||--o{ lesson_completions : earns
  lessons ||--o{ lesson_completions : "completed in"
```

| Table | Columns | Rules |
|---|---|---|
| `lesson_completions` | `id`, `center_id`, `account_id`, `lesson_id`, `completed_at timestamptz` | Unique (`account_id`, `lesson_id`); foreign keys restrict deletion; row-level security on |

- **Read:** a learner reads own rows; admin roles read the rows of their center.
- **Write:** no app role may insert, update or delete. Only `record_lesson_completion()` inserts.
- **Not tied to an enrollment:** a learner who joins the same course again keeps the completions.

**Unlock rule** (BR-14, BR-14a), computed at each read from the current lesson order:
1. Take the published lessons of the course, ordered by `position`.
2. Find the learner's furthest completed lesson among them.
3. That lesson, every lesson before it and the one right after it are open. Without a completion, only the first lesson is open.

| Teacher's change | Result for a learner who completed lessons 1–3 |
|---|---|
| Inserts a lesson between 1 and 2 | The new lesson is open; nothing closes |
| Inserts a lesson right after 3 | The new lesson is open; the old lesson 4 locks until the new one is done |
| Hides lesson 3 | Lesson 4 stays open; the completion returns when lesson 3 is shown again |
| Moves completed lesson 3 to the end | Every lesson of the course opens; no warning to the teacher (Thành, 2026-12-24) |
| Adds questions to lesson 2 | Lesson 2 stays completed |

**Migrations** (forward-only)
1. Story 1: `lesson_completions`, the two internal functions, `can_read_lesson()` with the unlock rule, `get_course_lessons()`, `mark_lesson_done()`, `LESSON_LOCKED` in `get_lesson_content()`, `get_my_courses()` with progress.
2. Story 2: none.
3. Story 3: `get_review_words()`.

`mark_lesson_done()` locks the lesson row before it checks for questions, as `save_question()` does. The database function deploys before the app, because the new app calls new functions; the old app ignores added columns.

## Component and state flows
**Mark a lesson as done**

```mermaid
sequenceDiagram
  participant L as Lesson view
  participant A as Learner app
  participant DB as Postgres
  L->>A: "Đã học xong" confirmed
  A->>DB: mark_lesson_done(lesson_id)
  alt saved
    DB-->>A: completed_at
    A->>DB: get_course_lessons, get_my_courses
    A-->>L: "Bài tiếp theo"
  else LESSON_LOCKED (teacher added a lesson before this one)
    A-->>L: message, then back to the course page with the new order
  else no network
    A-->>L: message; the button stays
  end
```

The app never stores a completion for later sending.

**Video playback.** One `<video>` element with the app's own controls; no player library.
- **Start:** only on tap. Before the first play, the player jumps to the saved position.
- **Position:** saved every 5 seconds, on pause and when the app goes to the background. WHEN the video ends, the app clears the saved position. A saved position beyond the video length counts as zero.
- **Failure:** on the first error, the player asks for a fresh link and continues at the same position. This covers an expired link. IF the retry fails, THEN the player shows "Không phát được video." with "Thử lại".
- **No username, no video:** IF the app has no username, THEN the player does not start (INV-2).

**Watermark.** Both usernames are text layers above the video, inside the player container. They ignore touches. The moving one changes place every 30 seconds while the video plays. It stays inside the visible picture and away from the fixed one.

**Full screen.** The player never calls the phone's own video player. The app tests what the browser can do, not the phone name.

```mermaid
flowchart TD
  T[Tap full screen] --> Q{Browser can show an element in full screen?}
  Q -->|yes: Android| N[Container in full screen, screen turned to landscape]
  Q -->|no: iPhone| P[Container fills the page, tab bar hidden]
  P --> R{Phone held upright?}
  R -->|yes| S[Player turned by 90 degrees, hint to rotate the phone]
  R -->|no| W[Player shown straight]
```

- **iPhone fact:** Safari gives full screen to video elements only ([WebKit bug 310661](https://bugs.webkit.org/show_bug.cgi?id=310661), a duplicate of the open bug 206854, checked 2026-12-24). The native video player would hide the username.
- **Turned player:** the picture is large even WHILE the iPhone rotation lock is on. The learner only turns the phone in the hand. (Thành, 2026-12-24)
- **Portrait videos** are never turned.
- **Closed ways out:** no download, casting or picture-in-picture control; the long-press menu is off. The app cannot block screen recording, screen mirroring or extra buttons that some browsers add.

**Offline start.** The phone stores the app files only, as today. The app stores no course, lesson, word or link for offline use (Thành, 2026-12-24).

```mermaid
stateDiagram-v2
  [*] --> checking: app opens
  checking --> signedIn: account loaded
  checking --> signedOut: no session, or the server ended it
  checking --> offline: a session is stored, the server is not reachable
  offline --> checking: network returns, or "Thử lại"
```

WHILE `offline`, the app shows the tab bar, the offline bar and "Thử lại". A network error never signs the learner out. Screens show the same message instead of an endless loading shape.

**Word review.** The app loads all words of the open lessons once, then builds rounds on the phone.
- Two rows with the same characters, pinyin and meaning count as one word.
- A round takes up to 20 random words, words not yet shown in this visit first.
- A round lives in memory only. Leaving the screen ends the round.

**Kept on the phone:** the last course, step ticks and video positions. Every key contains the account id, so two learners on one phone do not mix.

## Invariants and decisions
Local decisions continue above the highest id in use (AD-34, E02 design).

### AD-35 — One function computes the unlock order
- **Binds:** E03, E04
- **Prevents:** a course page, a file link and a teacher report that disagree on which lesson is open.
- **Rule:** Only `course_lesson_states()` computes lesson number, completion, lock state and next lesson. `can_read_lesson()`, `get_course_lessons()`, `get_my_courses()`, `get_review_words()` and later teacher reports read from it.

### AD-36 — One insert path for completions
- **Binds:** E03, E04
- **Prevents:** double completions; a completion written by an app.
- **Rule:** `mark_lesson_done()` and the later `submit_quiz()` record a completion only through `record_lesson_completion()`. No function updates or deletes a completion.

### AD-37 — Open lessons are computed, not stored
- **Binds:** E03, E04
- **Prevents:** stored lock states that go stale after a teacher changes the course.
- **Rule:** The database stores completions only. The lock state always follows the current lesson order.

### AD-38 — Own player on the browser's video element
- **Binds:** E03
- **Prevents:** extra download on cheap phones; a library that opens the native player on iPhone.
- **Rule:** The player uses the browser's `<video>` element with own controls. No player library is added.
- **Why:** The player from E02 already covers play, seek and time. Video.js v10 is about 164–316 kB in the [published sizes](https://www.mux.com/blog/video-js-v10-is-ready-for-your-mux-videos) and is built for streaming formats that v1 does not use. *Changes* the library sentence of AD-7.

### AD-39 — Full screen always belongs to the player container
- **Binds:** E03
- **Prevents:** a full-screen video without the username (INV-2).
- **Rule:** Full screen acts on the container that holds the video, both usernames and the controls. No code calls the native video full screen.

### AD-40 — The lesson view gets learner features through one input
- **Binds:** E03, E04
- **Prevents:** a teacher preview that writes learning records or shows a learner's name.
- **Rule:** `LessonView` shows learner features only when the `learner` input exists. The package still calls no database, storage or analytics code.

### AD-41 — Only app files are kept for offline use
- **Binds:** E03, E04
- **Prevents:** old content that stays readable after access ends (INV-4) or after a login on another phone (INV-1).
- **Rule:** The service worker stores app files only. No learner data or lesson content enters a persistent cache. A network error never ends the session on the phone.

### AD-42 — Phone-only study state carries the account id
- **Binds:** E03, E04
- **Prevents:** one learner's positions and ticks that appear for another learner on the same phone.
- **Rule:** Every phone storage key for study state contains the account id. Only `apps/learner/src/platform/storage.ts` reads or writes these keys.

**Check against OKRs and invariants:** course access and end date (BR-06, INV-4) hold through AD-35 and AD-41; one active device (INV-1) through the session check and AD-41; private video (BR-07) through the 3-hour links; watermark (INV-2) through AD-39; completion and progress (BR-11, BR-12) through AD-35 and AD-36; lesson order (BR-14, BR-14a) through AD-37; learners only (INV-3) through `mark_lesson_done()` and AD-40. The video events give the first finished video (OKR-2), and the study events give weekly study (OKR-3). One conflict with a spine decision exists: the library sentence of AD-7, changed by AD-38.

## Stack
The arch spine [Stack](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#stack) applies unchanged. This epic adds no package and no metered service. Video and audio traffic count toward the Supabase limits already listed in the spine.

## Spine impact and deferred
**Spine impact** (applied to the arch spine together with this document):
- AD-7: the player has no library (AD-38).
- Contract index: `course_lesson_states()`, `record_lesson_completion()` and the `learner` input of the lesson view.

**For the quiz epic:** `submit_quiz()` calls `record_lesson_completion()`; teacher reports read `course_lesson_states()`; best scores are added to `get_course_lessons()`; the Kiểm tra step receives its quiz actions through the `learner` input.

**Deferred to `bmad-build`:** exact SQL and test files; Vietnamese texts of new messages; layout inside `DESIGN.md`; how the iPhone page mode closes on a back swipe.

## Open questions
- **TQ-1 — Turned player on a real iPhone:** does dragging the seek bar work while the player is turned by 90 degrees? No iPhone is available to the builder. Thành checks it in story 2. Fallback: the player is not turned and only shows the rotate hint.
- **TQ-2 — Browser extras on Android:** which buttons does Samsung Internet add over a video? Thành checks it on the low-cost phone in story 2.
