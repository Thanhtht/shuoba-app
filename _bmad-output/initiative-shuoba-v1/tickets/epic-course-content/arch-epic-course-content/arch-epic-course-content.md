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

**Two teachers, one notes page.** `save_lesson_notes` refuses a save made from an old version. The page then says that another teacher changed the notes, and offers to view the newer text or overwrite it (Thành, 2026-12-22).

## Data schema and migrations
All tables live in `public`, carry `center_id` (AD-17) and have row-level security on (AD-2). Ids are UUIDs.

```mermaid
erDiagram
  courses ||--o{ lessons : contains
  lessons ||--o| lesson_notes : has
  lessons ||--o{ videos : has
  lessons ||--o{ video_uploads : "waits for"
  videos |o--o{ video_uploads : "replaced by"
  lessons ||--o{ vocabulary_items : has
  lessons ||--o{ questions : has
  questions ||--|| question_answer_keys : "graded by (hidden)"
```

| Table | Columns (type, rule) | Readable by |
|---|---|---|
| `courses` (extended) | adds `short_description text`, `position int` (existing rows numbered by `created_at`) | As today |
| `lessons` | `course_id`, `name text`, `short_description text`, `position int`, `status` (`draft`, `published`, `hidden`), `first_published_at timestamptz null`, `created_at` | `can_read_lesson()` |
| `lesson_notes` | `lesson_id` primary key, `content jsonb` (editor document, not HTML), `version int`, `updated_by`, `updated_at` | `can_read_lesson()` |
| `videos` | `lesson_id`, `kind` (`lecture`, `situation`), `title text`, `position int`, `file_path text`, `size_bytes bigint`, `duration_seconds int null` | `can_read_lesson()` |
| `video_uploads` | `lesson_id`, `video_id null` (set for a replacement), `kind`, `title`, `size_bytes`, `file_path`, `created_by`, `created_at` | Admin roles |
| `vocabulary_items` | `lesson_id`, `position int`, `hanzi text`, `pinyin text`, `meanings jsonb` (`{"vi": "…"}`), `audio_status` (`pending`, `ready`, `failed`), `audio_source null` (`generated`, `recorded`), `audio_path null` | `can_read_lesson()` |
| `questions` | `lesson_id`, `position int`, `text`, `answers jsonb` (2–4 of `{ id, text }`) | `can_read_lesson()` |
| `question_answer_keys` | `question_id` primary key, `correct_answer_id` | Admin roles only (BR-09) |
| `files_to_delete` | `bucket`, `path`, `queued_at`, `attempts int` | Service role only |

**Words belong to one lesson.** Each lesson stores its own words; there is no shared dictionary (Thành, 2026-12-22). The same word in two lessons is two rows, each with its own meaning and audio file.

**Notes format.** `content` stores the editor's JSON document. The allowed node types are paragraph, small heading, bullet list, numbered list, bold and image. The lesson view draws only these types, so pasted code or styles can never run or appear. An image node stores the file path, not a link.

**Deleting.** No app role gets a delete grant. Only the SQL functions of the [seam contracts](#story-seam-contracts) delete rows, after they check the rule. A lesson with `first_published_at` set is never deleted (BR-13). Words, videos and questions are content, not learning records, and are deleted for good.

**Rule for the quiz epic:** a quiz attempt stores its own copy of the question texts, the answers and the correct answer. An attempt never points to a `questions` row with a foreign key. Later edits or deletions therefore never change past results.

**Status rules in the database:** `set_lesson_status` allows `draft → published`, `published → hidden` and `hidden → published`. A trigger refuses a new Lớp for a hidden course with `COURSE_HIDDEN` (E02-REQ-03).

**Audit actions added:** `course_shown`, `lesson_published`, `lesson_hidden`, `lesson_shown`, `lesson_deleted`; `details` holds `course_id` and `lesson_id` only (AD-23).

**File storage** (three private buckets, created by migration)

| Bucket | Path | Limits set on the bucket |
|---|---|---|
| `lesson-videos` | `{center_id}/{course_id}/{lesson_id}/{upload_id}.mp4` | `video/mp4`; 50 MB on the free plan, 200 MB on Pro |
| `lesson-audio` | `{center_id}/{lesson_id}/{vocabulary_item_id}/{file_id}.{mp3 or m4a}` | MP3 and M4A; 2 MB |
| `lesson-images` | `{center_id}/{lesson_id}/{file_id}.{jpg or png}` | JPEG and PNG; 2 MB |

Every new file gets a new name. A replaced file therefore never shows an old copy from a cache, and the old file works until the new one is ready (E02-REQ-34). Storage read policies call `can_read_lesson()` with the lesson id from the path. Only admin roles of the same center can upload. A video upload also needs its `video_uploads` row.

**Migration sequence** (forward-only; no existing data is changed except course positions)
1. Story 1: course columns, `lessons`, `lesson_notes`, `can_read_lesson()`, `get_lesson_content()`, `files_to_delete`, image bucket, audit actions, policies
2. Story 2: `videos`, `video_uploads`, video bucket, functions
3. Story 3: `vocabulary_items`, audio bucket, functions
4. Story 4: `questions`, `question_answer_keys`, functions

Each story replaces `get_lesson_content()`, the empty-lesson check and the draft delete with a version that includes its new table.

## Component and state flows
<!-- open -->
**Lesson status**

```mermaid
stateDiagram-v2
  [*] --> draft: create_lesson
  draft --> published: publish (has content, no upload in progress)
  published --> hidden: hide
  hidden --> published: show
  draft --> [*]: delete_draft_lesson
```

**Video upload.** The browser sends the file straight to storage with the resumable (TUS) protocol; no Edge Function carries the file.

```mermaid
sequenceDiagram
  participant W as Admin website
  participant DB as Postgres
  participant ST as Storage
  W->>W: check MP4, size, H.264 video, AAC audio
  W->>DB: start_video_upload(lesson, title, kind, size, video_id or null)
  DB-->>W: upload_id, file_path
  loop 6 MB parts
    W->>ST: send part (fresh access token)
    ST-->>W: saved position, shown as a percentage
  end
  alt network drops
    W->>ST: ask for the saved position, continue from it
  else teacher cancels
    W->>DB: cancel_video_upload (old file stays)
  end
  W->>DB: finish_video_upload(upload_id)
  DB->>DB: check that the stored file exists
  DB->>DB: insert the video, or swap file_path and queue the old file for deletion
```

- **Checks:** the browser reads the codec from the file before it sends anything. The storage bucket enforces type and size again on the server (BR-08). The codec check runs in the browser only.
- **Token:** the browser takes a fresh access token before each part, because a token lives one hour and an upload can take longer.
- **Closed tab:** the upload row stays. Within 24 hours the lesson page offers "Tải tiếp" (the teacher picks the same file again) or "Huỷ". Supabase keeps an unfinished upload for up to 24 hours ([docs](https://supabase.com/docs/guides/storage/uploads/resumable-uploads), checked 2026-12-22).
- **Upload in progress (E02-REQ-37)** means a `video_uploads` row younger than 24 hours. An older row no longer blocks publishing, and `content-cleanup` removes it.
- **File stored but not finished:** IF the tab closes after the last part, THEN the lesson page calls `finish_video_upload` when the teacher opens it again.

**Word audio**

```mermaid
sequenceDiagram
  participant W as Admin website
  participant DB as Postgres
  participant EF as tts-generate
  participant G as Google TTS
  participant ST as Storage
  W->>DB: save_vocabulary (words appear at once, audio pending)
  loop up to 20 words per call
    W->>EF: vocabulary_item_ids
    EF->>EF: check admin role, session and center
    EF->>G: characters, configured voice
    alt Google answers
      EF->>ST: store a new MP3
      EF->>DB: set ready, only if the characters are unchanged and no recording exists
    else error or timeout
      EF->>DB: set failed
    end
    EF-->>W: one result per word
  end
```

- **Never lost:** words are saved before any audio is made. WHEN a teacher opens a lesson with `pending` words, the page continues the generation. `failed` words wait for "Tạo lại".
- **Unchanged characters** keep their audio file, for a generated file and for a recording (E02-REQ-47).
- **Changed characters** queue the old file for deletion and set `pending`, also when the old file was a recording.

**Deleting files.** SQL cannot delete stored files; only the Storage API can ([docs](https://supabase.com/docs/guides/storage/management/delete-objects), checked 2026-12-22). SQL functions therefore write the path to `files_to_delete`. The website then calls `content-cleanup`, which deletes the files and the rows. A failed deletion stays in the list for the next call. `content-cleanup` also removes note images that no notes page uses after 24 hours.

**Opening files.** The lesson view asks for a signed link valid 10,800 seconds for each file (BR-07). IF a link has expired, THEN the lesson view asks for a new one, and storage checks `can_read_lesson()` again.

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
