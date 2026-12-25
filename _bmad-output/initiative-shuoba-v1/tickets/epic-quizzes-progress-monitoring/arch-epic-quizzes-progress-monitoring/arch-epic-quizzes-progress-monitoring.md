---
title: "E04 Quizzes, progress and monitoring — Epic Technical Design"
template: arch-epic
label: "Epic Technical Design"
version: 1.1.0
status: final
created: "2026-12-25"
updated: "2026-12-25"
sources:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
---

# E04 Quizzes, progress and monitoring — Epic Technical Design

## Table of Contents
- [Context and inherited spine](#context-and-inherited-spine) — owned capabilities, invariants, binding decisions
- [Codebase grounding](#codebase-grounding) — what exists, and what must change
- [Story seam contracts](#story-seam-contracts) — SQL functions, error codes, lesson view inputs, events
- [Data schema and migrations](#data-schema-and-migrations) — attempt table, explanation, migration order
- [Component and state flows](#component-and-state-flows) — submission, quiz screens, progress numbers, Excel
- [Invariants and decisions](#invariants-and-decisions) — AD-43..AD-50
- [Stack](#stack) — Excel library
- [Spine impact and deferred](#spine-impact-and-deferred) — changes elsewhere
- [Open questions](#open-questions)

## Context and inherited spine
Readers: builders and coding agents who build the two stories of the [Quizzes, progress and monitoring epic](../epic-quizzes-progress-monitoring.md).

**Owns:** quizzes and the rest of completion and progress (CAP-6, CAP-7), learning monitoring (CAP-8). **Driving requirements:** E04-REQ-01..E04-REQ-64 in the [epic Requirements](../epic-quizzes-progress-monitoring.md#requirements).

**Target OKRs:** BRD acceptance (OKR-1), 3 lessons in the first month (OKR-4), funnel drop-off (OKR-5).

**Invariants:** course access (BR-06, INV-4), server grading (BR-09, BR-10), permanent completion (BR-11), course progress (BR-12), lessons in order (BR-14, BR-14a), learners only in the learner app (INV-3).

**Binding parent decisions** from the [arch spine](../../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions): sessions checked on every request (AD-5), completion written only by the database (AD-9), no hard delete (AD-10), learning data stays in the database (AD-11), one `track()` wrapper (AD-12), `center_id` on every record (AD-17), anonymized accounts keep learning records (AD-18).

From the [E02 design](../../epic-course-content/arch-epic-course-content/arch-epic-course-content.md#invariants-and-decisions): one lesson view (AD-26), the lesson content never holds a correct answer (AD-29), attempts keep their own copy (AD-30). From the [E03 design](../../epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md#invariants-and-decisions): one unlock function (AD-35), one insert path for completions (AD-36), learner features through one input (AD-40).

## Codebase grounding
Inspected in the repo on 2026-12-25 (`main` at PR #55).

| Existing part | What E04 builds on or changes |
|---|---|
| `questions` (`20261222000012_course_content_questions.sql`) | The app role may read this table directly while the lesson is readable. An explanation column here would leak before submission |
| `question_answer_keys` | Only admins read it. The explanation goes here |
| `save_question()` | Makes new answer ids at every save, also when nothing changed. Has no explanation input |
| `course_lesson_states()`, `record_lesson_completion()` (`20261224000013_learning_completion_unlock.sql`) | Used as they are |
| `get_lesson_content()`, `get_course_lessons()` | Get the learner's quiz status and best score |
| `QuestionsView` (`packages/lesson-view`) | Draws one question per screen for the teacher's preview. A learner sees "Phần kiểm tra sẽ có trong bản sau" |
| `LessonPage` (`apps/learner`) | Holds the completion flow that the quiz pass repeats |
| `CohortListPage` (`apps/admin`) | Rows do not open a Lớp yet; no A09 page exists |
| `cohorts` | Has an end date but no start date. The A09 mockup shows "Khai giảng"; the page header shows only "Học đến" |
| `LearnerDetailPage` (`apps/admin`) | Already edits the full name (PR #29) and refuses an empty one. `audit_accounts_update()` logs only the device limit, so a name change leaves no log row |
| `setAccessEndDate()` and its dialog | Reused for "Gia hạn"; the audit trigger already logs it |

Tests: Vitest for units and components, pgTAP in `supabase/tests/database/`, Playwright end to end.

## Story seam contracts
**SQL functions called by the apps**

| Function | Story | Returns | Error codes |
|---|---|---|---|
| `save_question(..., p_explanation)` | 1 | As today. `null` keeps the stored explanation, an empty text removes it | As today |
| `get_lesson_content(lesson_id)` (extended) | 1 | Adds `quiz` for learners: `attempt_count`, `best_score_percent`. `null` for admins | As today |
| `submit_quiz(lesson_id, submission_id, items)` | 1 | The attempt result (below) | `QUESTIONS_CHANGED`, `LESSON_LOCKED`, `NOT_FOUND`, `BAD_REQUEST`, `FORBIDDEN` for admins |
| `get_latest_quiz_attempt(lesson_id)` | 1 | The attempt result, or `null` without an attempt | `LESSON_LOCKED`, `NOT_FOUND` |
| `get_course_lessons(course_id)` (extended) | 1 | Adds `best_score_percent` | As today |
| `get_cohort_progress(cohort_id)` | 2 | The Lớp overview (below) | `NOT_FOUND`, `FORBIDDEN` for learners |
| `get_learner_progress(account_id)` | 2 | Per actively enrolled course: each published lesson with `completed_at`, `best_score_percent`, `attempt_count` | `NOT_FOUND`, `FORBIDDEN` for learners |

All functions raise `SESSION_ENDED` or `ACCOUNT_LOCKED` first. `QUESTIONS_CHANGED` is new in `packages/shared/src/errors.ts`.

**Submission `items`:** one entry per question, in the order shown: `question_id`, `answer_ids` (all answers in the order shown), `chosen_answer_id`.

**Attempt result:** `attempt_id`, `submitted_at`, `correct_count`, `total_count`, `score_percent`, `passed`, `completed_lesson`, `completed_course`, `best_score_percent`, `attempt_count`, `items`. Each item holds `text`, `answers`, `chosen_answer_id`, `correct_answer_id`, `explanation`.

**Lớp overview:** `cohort` (name, course name, end date), `lessons` (id, number, name) and `learners`. Each learner holds `account_id`, `enrollment_id`, `full_name`, `username`, `phone`, `access_end_date`, `ends_soon`, `status`, `idle_days`, `last_study_at`, `current_lesson_number`, `lessons_done`, `lessons_total`, `latest_score_percent`, `latest_passed` and `cells` (lesson id, completed, best score). `status` is `expired`, `locked`, `password_not_set`, `finished`, `behind` or `studying`.

**Internal SQL function** (story 1; no app role may call it; every function above that returns a best score uses it): `learner_lesson_progress(account_id, course_id)` returns the rows of `course_lesson_states()` with best score and number of attempts.

**Lesson view inputs.** The existing `learner` input gets `quiz`:

| Field of `learner.quiz` | Use |
|---|---|
| `attemptCount`, `bestScorePercent` | Start screen of the Kiểm tra step; shuffle from the second attempt |
| `onStart()` | Analytics |
| `onSubmit(submissionId, items)` | Returns the result, `changed` (questions changed) or an error message |
| `onLoadLatest()` | Latest attempt for "Xem lại bài làm gần nhất" |

WHEN the `learner` input is absent, the teacher's preview stays as it is.

**Analytics events** (story 1): `quiz_started` and `quiz_submitted`, with `account_id` and `lesson_id`; `quiz_submitted` adds `passed`. `lesson_completed` is also sent WHEN `completed_lesson` is true.

## Data schema and migrations
```mermaid
erDiagram
  accounts ||--o{ quiz_attempts : makes
  lessons ||--o{ quiz_attempts : "tested in"
  questions ||--|| question_answer_keys : "key and explanation (hidden)"
```

| Table | Columns | Rules |
|---|---|---|
| `quiz_attempts` (new) | `id`, `center_id`, `account_id`, `lesson_id`, `submission_id`, `submitted_at`, `correct_count`, `total_count`, `score_percent`, `passed`, `completed_lesson`, `completed_course`, `items jsonb` | Unique (`account_id`, `submission_id`); foreign keys to account and lesson restrict deletion; index (`account_id`, `lesson_id`, `submitted_at`); row-level security on |
| `question_answer_keys` | adds `explanation text` | Read by admins only, as today |

- **`items`** is the copy of the quiz as the learner saw it: texts, order, chosen answer, correct answer, explanation. `question_id` inside is plain data, not a foreign key.
- **Access:** no app role has a direct grant on `quiz_attempts`. Learners and admins read attempts only through the functions above.
- **No update, no delete:** an attempt never changes after the insert. A corrected answer key does not regrade earlier attempts (Thành, 2026-12-25). An anonymized account keeps its attempts; `items` holds no personal data.
- **Size:** about 5 KB per attempt with 10 questions (estimate). 300 learners × 30 lessons × 3 attempts ≈ 135 MB, inside the 8 GB database of Supabase Pro.

**Migrations** (forward-only)
1. Story 1: `explanation`, new `save_question()`, `quiz_attempts`, `learner_lesson_progress()`, `submit_quiz()`, `get_latest_quiz_attempt()`, extended `get_lesson_content()` and `get_course_lessons()`.
2. Story 2: `get_cohort_progress()`, `get_learner_progress()`, name change in `audit_accounts_update()` (ids only, no name in the log, AD-23).

`save_question()` gets the new input with a default, and the old version is dropped. The old admin website therefore keeps working between the database deploy and the app deploy.

## Component and state flows
**Submit a quiz**

```mermaid
sequenceDiagram
  participant L as Lesson view
  participant A as Learner app
  participant DB as Postgres
  L->>A: "Nộp bài" (submission id, items)
  A->>DB: submit_quiz()
  Note over DB: 1 session 2 access and lock 3 known submission id 4 questions unchanged 5 grade, store, complete
  alt stored now or stored before
    DB-->>A: attempt result
    A-->>L: celebration or result
  else QUESTIONS_CHANGED
    DB-->>A: refused, nothing stored
    A->>DB: get_lesson_content()
    A-->>L: "Câu hỏi vừa được cập nhật", quiz restarts
  else no network
    A-->>L: message; answers and submission id stay
  end
```

- **Same moment as a teacher's save:** `submit_quiz()` takes a shared lock on the lesson row. `save_question()` and `delete_question()` take the exclusive lock, so a submission is graded with either the old or the new questions, never a mix. Learners do not wait for each other.
- **Answers changed after a failed send:** the app makes a new submission id. The first send may have arrived, so both attempts can exist. The learner saw no result in between.
- **All questions deleted meanwhile:** after the reload the lesson has no Kiểm tra step and offers "Đã học xong".

**What counts as changed questions.** The server compares the question ids and all answer ids of the submission with the current ones (Thành, 2026-12-25).

| Teacher's action during a quiz | Learner's submission |
|---|---|
| Changes a question text, an answer or the correct answer | Refused, restart |
| Adds or deletes a question | Refused, restart |
| Changes only the explanation | Accepted |
| Changes only the order of the questions | Accepted |
| Opens and saves without a change | Accepted |

**Quiz screens**

```mermaid
stateDiagram-v2
  [*] --> start: Kiểm tra step
  start --> question: "Bắt đầu" or "Làm lại"
  question --> question: next, "Trả lời sau"
  question --> review: every question answered
  review --> question: change one answer
  review --> celebration: passed, lesson newly completed
  review --> result: any other result
  celebration --> answers
  result --> answers: "Xem lại bài làm"
  start --> answers: "Xem lại bài làm gần nhất"
  result --> question: "Làm lại"
```

**Shuffling.** The app shuffles questions and answers WHEN `attempt_count` is above 0. Letters A to D follow the shown order, so an explanation must not name a letter. The question editor shows this hint under the explanation field.

**Answers after a failed attempt.** A failed result also shows the correct answers and explanations. A learner can guess once, read the answers and pass the next attempt. Thành accepts this (2026-12-25); teachers see the number of attempts per lesson.

**Progress numbers.** Days are calendar days in Vietnam time.
- **Last study:** the latest completion or submitted quiz in any lesson of the course, hidden lessons included.
- **Idle days:** days since the later of last study and enrollment date.
- **Status**, first match wins: `expired`, `locked`, `password_not_set`, `finished`, `behind` (idle days ≥ 7), `studying`. A course without a published lesson never gives `finished`. A locked account is never `behind` (Thành, 2026-12-25).
- **Order:** idle days descending; `finished`, `expired` and `locked` last.
- **Current lesson:** the row with `is_next`. IF the learner has no completion and no attempt, THEN the website shows "Chưa bắt đầu".
- **Excluded:** removed enrollments and anonymized accounts.

**Excel export**

```mermaid
flowchart LR
  T["Xuất Excel"] --> F[Load get_cohort_progress again]
  F -->|ok| P[Page shows the new numbers]
  P --> X[Browser writes both sheets from the same data]
  X --> D[Download]
  F -->|error| E[Message, no file]
```

The browser builds the whole file in memory before the download starts. Phone numbers are text cells; scores and progress keep their number type.

## Invariants and decisions
Local decisions continue above the highest id in use (AD-42, E03 design).

### AD-43 — An attempt is a closed copy
- **Binds:** E04, E05
- **Prevents:** results that change after a teacher edits a question; a direct read of answer copies.
- **Rule:** `submit_quiz()` is the only code that writes `quiz_attempts`. No code updates or deletes an attempt. App roles read attempts only through SQL functions.

### AD-44 — The explanation lives with the answer key
- **Binds:** E04
- **Prevents:** an explanation that gives the answer away before submission (BR-09).
- **Rule:** The explanation is a column of `question_answer_keys`. No column of `questions` and no field of `get_lesson_content()` holds an explanation.
- **Why:** learners can read the `questions` table directly.

### AD-45 — Answer ids tell which version of a question was answered
- **Binds:** E04
- **Prevents:** grading old answers against new questions; a second version counter that can drift.
- **Rule:** `save_question()` makes new answer ids only WHEN the question text, an answer or the correct answer changes. `submit_quiz()` refuses a submission whose question ids or answer ids differ from the current ones.

### AD-46 — One submission id per set of answers
- **Binds:** E04
- **Prevents:** two attempts after a lost reply; a celebration that disappears on the second reply.
- **Rule:** The app creates the submission id and keeps it until the learner changes an answer. `submit_quiz()` returns the stored attempt for a known id, including `completed_lesson` and `completed_course`.

### AD-47 — The database alone decides score and pass
- **Binds:** E04, E05
- **Prevents:** 79.59% shown as 80% on one screen and as failed on another.
- **Rule:** `passed` is `correct_count * 100 >= total_count * 80`. `score_percent` is the whole-number division `correct_count * 100 / total_count`. Apps show both values and never compute them.

### AD-48 — Shuffling happens on the phone
- **Binds:** E04
- **Prevents:** a server record for a quiz that was only started.
- **Rule:** The app shuffles; the server grades by id and stores the order that the learner saw. A started quiz leaves no record.

### AD-49 — One source for progress numbers
- **Binds:** E04, E05
- **Prevents:** an Excel file that disagrees with the screen (E04-REQ-59).
- **Rule:** Best score and number of attempts come only from `learner_lesson_progress()`. Status, idle days and row order come only from `get_cohort_progress()`. The Excel file uses the reply that the page shows.

### AD-50 — The browser builds the Excel file
- **Binds:** E04
- **Prevents:** a server function with its own copy of the numbers.
- **Rule:** The admin website builds the file with `write-excel-file`, loaded only WHEN the teacher exports. It replaces ExcelJS (Thành, 2026-12-25).

**Check against OKRs and invariants:** server grading (BR-09, BR-10) holds through AD-43, AD-44 and AD-47; course access and lesson order (BR-06, INV-4, BR-14, BR-14a) through `can_read_lesson()`, which `submit_quiz()` and `get_latest_quiz_attempt()` call first; completion and progress (BR-11, BR-12) through `record_lesson_completion()` and AD-49; learners only (INV-3) through the `FORBIDDEN` check. Completion dates and enrollment dates give the first-month count (OKR-4). The quiz events close the funnel (OKR-5). No conflict with a spine decision exists; AD-50 changes only the Stack row.

## Stack
| Name | Version |
|---|---|
| write-excel-file (replaces ExcelJS) | 4.1 |

Checked on 2026-12-25 on npm. ExcelJS had its last stable release on 2023-10-19, and `npm audit` reports known problems in packages it needs. Measured compressed size: ExcelJS 271 kB, write-excel-file 21 kB. A test file with two sheets, text phone numbers and percent cells opened correctly in a second library. This epic adds no metered service.

## Spine impact and deferred
**Spine impact** (applied to the arch spine together with this document): Stack row ExcelJS; Contract index row for the quiz and progress functions.

**Ticket impact** (applied to the epic and its stories): new status "Đã khoá" (E04-REQ-64). The name edit of QT-10 already exists since PR #29; story 2 adds only the log row (E04-REQ-52).

**Deferred to `bmad-build`:** exact SQL and test files; Vietnamese texts of new messages; layout inside `DESIGN.md`; column widths of the Excel file.

## Open questions
None that block a story.
