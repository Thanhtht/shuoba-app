---
title: "E02 Course content — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: draft
created: "2026-12-22"
updated: "2026-12-22"
sources:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
---

# E02 Course content — Epic Technical Design

## Table of Contents

## Context and inherited spine
<!-- open -->
Readers: builders and coding agents who build the stories of the [Course content epic](../epic-course-content.md). This document fixes the tables, functions, file rules and shared screen code that more than one story, or a later epic, depends on.

**Owns:** course content (CAP-3). **Driving requirements:** E02-REQ-01..E02-REQ-62 in the [epic Requirements](../epic-course-content.md#requirements).

**Target OKR:** BRD acceptance (OKR-1), functions QT-01 to QT-05 and QT-11.

**Invariants:** course access (BR-06), private video with 3-hour links (BR-07), video type and size (BR-08), answers hidden from learners (BR-09), no hard delete of learning data (BR-13), lessons in order (BR-14a).

**Binding parent decisions** from the [arch spine](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions), read-only here:
- Supabase is the whole backend; every table has row-level security (AD-2)
- Secrets stay in Edge Functions (AD-3)
- Ended sessions lose access on the next request (AD-5)
- `can_access_course()` decides course access (AD-6)
- Private MP4 and 3-hour signed links (AD-7)
- Audio is generated once, on the server (AD-8)
- Correct answers sit in a table that learners cannot read (AD-9)
- No hard delete (AD-10), everything to rebuild the backend in the repo (AD-15), `center_id` on every record (AD-17)

From the [E01 design](../../epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md#invariants-and-decisions): the audit log is insert-only and holds no personal data (AD-23).

## Codebase grounding
<!-- open -->
Inspected in the repo on 2026-12-22 (`main` at PR #38).

| Existing part | What E02 builds on |
|---|---|
| `courses` table (`20261218000002_courses_cohorts_enrollments.sql`) | Has `name` and `status` (`active`, `hidden`) only. E02 adds columns; existing rows stay |
| `can_access_course()`, `is_session_active()`, `current_center_id()`, `current_account_role()` (`20261218000004_helpers.sql`) | `can_access_course()` does not look at the course status, so a hidden course already keeps its learners (E02-REQ-04) |
| Row-level security pattern (`20261218000005_rls_policies.sql`) | Revoke all, grant exact columns, every policy checks session and center. No role has a delete grant |
| `audit_log.action` check constraint and `audit_courses_update()` | The allowed action list is closed: E02 must extend it. Showing a hidden course again is not logged yet |
| Edge Function layout (`handler.ts` with injected dependencies, thin `index.ts`, `_shared/http.ts`) | `tts-generate` and the file clean-up function follow it |
| `packages/shared/src/errors.ts` | One list of error codes; SQL functions raise the code as their message |
| Admin website: `AdminApi` interface with fakes in tests, TanStack Query, `Modal`, `ConfirmDialog` | Content pages follow it. The sidebar has no "Nội dung" group yet |
| `packages/shared` | Holds no React code |
| Learner app | Has no lesson screen; `apps/learner/src/index.css` holds the learner design tokens |
| Storage | No bucket, storage policy or stored file exists |

Tests: Vitest for units, pgTAP in `supabase/tests/database/`, Playwright end to end.

## Story seam contracts
<!-- open -->
**Shared lesson view.** A new workspace package `packages/lesson-view` holds the React lesson screen. The admin website shows the package in a phone frame (E02-REQ-22). The learner app uses the same package in the learning epic. The package draws and plays; it never reads or writes the database. It receives the lesson content, a function that returns a file link, and callbacks. The learner design tokens move into this package, and `apps/learner` imports them.

**One content shape.** `get_lesson_content(lesson_id)` returns one JSON object: lesson, notes, videos, vocabulary items, questions with answers. The object never holds the correct answer. Teachers and learners call the same function.

**One read rule.** `can_read_lesson(lesson_id)` is true for an admin role of the lesson's center, or for a learner WHILE the lesson is published and `can_access_course()` is true. Every learner read of content and every file link uses this function. The learning epic adds the unlock order (BR-14, BR-14a) inside this function only.

**SQL functions called by the admin website**

| Function | Story | Does | Error codes |
|---|---|---|---|
| `create_lesson(course_id, name, short_description)` | 1 | Adds a draft at the end | `NOT_FOUND` |
| `set_lesson_status(lesson_id, status)` | 1 | Publishes, hides, shows; writes the audit row | `LESSON_EMPTY`, `UPLOAD_IN_PROGRESS`, `FORBIDDEN` |
| `delete_draft_lesson(lesson_id)` | 1 | Deletes a never-published lesson with its content | `LESSON_WAS_PUBLISHED` |
| `reorder_lessons(course_id, ids)`, `reorder_lesson_items(lesson_id, kind, ids)` | 1, 2, 3, 4 | Saves a full order in one step | `ORDER_CHANGED` when the id set no longer matches |
| `save_lesson_notes(lesson_id, content, expected_version)` | 1 | Saves the notes page | `NOTES_CHANGED`, `LAST_CONTENT` |
| `start_video_upload`, `finish_video_upload`, `cancel_video_upload`, `delete_video` | 2 | Video life cycle | `VIDEO_TOO_LARGE`, `VIDEO_FILE_MISSING`, `LAST_CONTENT` |
| `save_vocabulary(lesson_id, items, mode)`, `update_vocabulary_item`, `delete_vocabulary_item`, `set_vocabulary_recording` | 3 | Word list; `mode` is `append` or `replace_all` | `VOCABULARY_INVALID`, `LAST_CONTENT` |
| `save_question(lesson_id, question_id, text, answers, correct_index)`, `delete_question` | 4 | Saves a question and its answer key together | `QUESTION_INVALID` |

Edits of one plain field (course name, lesson name, video title) stay direct table writes under admin policies.

**Edge Functions**

| Function | Story | Input | Success output |
|---|---|---|---|
| `tts-generate` | 3 | `{ vocabulary_item_ids }` (1–20) | One result per word: `ready` or `failed` |
| `content-cleanup` | 1 | `{}` | Count of deleted files and of files left |

**Two teachers, one notes page.** [ASSUMPTION: `save_lesson_notes` refuses a save made from an old version, and the page offers to view the newer text or overwrite it.]

## Data schema and migrations
<!-- open -->

## Component and state flows
<!-- open -->

## AI and probabilistic boundaries
<!-- open -->

## Invariants and decisions
<!-- open -->

## Stack
<!-- open -->

## Spine impact and deferred
<!-- open -->

## Open questions
<!-- open -->
