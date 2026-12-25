---
type: epic
title: "Quizzes, progress and monitoring"
parent: initiative-shuoba-v1
covers: [CAP-6, CAP-7, CAP-8]
okrs: [OKR-1, OKR-4, OKR-5]
invariants: [BR-06, INV-4, BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a, INV-3]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: []
refined: true
risk: high
---

# Quizzes, progress and monitoring

## Description

Learners take quizzes; passing at 80% completes the lesson and opens the next. Admins follow cohorts, learner detail and export to Excel ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e04-quizzes-progress-and-monitoring)).

## Outcome

A learner passes a quiz, lesson 2 opens, and the admin sees it in the cohort overview.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | 2 |
| OKR-4 | Learners who complete at least 3 lessons in their first month | n/a | 40% | 65% | 85% | Progress records, end of month 1 | 1, 2 |
| OKR-5 | Largest drop between two funnel steps (login → course → video → quiz → pass) | n/a | ≤ 40% | ≤ 25% | ≤ 10% | Analytics funnel, monthly | 1 |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-06, INV-4, BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a, INV-3. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Requirements

Settled with Thành section by section on 2026-12-25, from the [PRD](../../prd-shuoba-v1/prd-shuoba-v1.md) (CAP-6 to CAP-8, UJ-1, UJ-2, UJ-4), the client BRD (HV-05, HV-09, HV-10, QT-09, QT-10), the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md) (AD-9, AD-11, AD-12) and [EXPERIENCE.md](../../ux-system-shuoba-v1/EXPERIENCE.md).

**Question explanation**
- **E04-REQ-01 — Write an explanation:** WHEN a teacher saves a question with an explanation text, the system shall store the text with that question.
- **E04-REQ-02 — Explanation is optional:** WHILE a question has no explanation, the learner app shall show no explanation area for it.
- **E04-REQ-03 — Explanation stays hidden:** IF a learner requests an explanation of a question before submission, THEN the server shall refuse it (BR-09).

**Taking the quiz**
- **E04-REQ-04 — Open at any time:** The Kiểm tra step shall let a learner start the quiz of an open lesson at any time, without a time limit.
- **E04-REQ-05 — One question per screen:** The quiz shall show one question per screen with its answers and "Câu {n}/{total}".
- **E04-REQ-06 — Answer later:** WHEN a learner taps "Trả lời sau", the quiz shall show the next question and return to the skipped one after the last question.
- **E04-REQ-07 — Review before submitting:** WHEN every question has an answer, the quiz shall list all questions with the chosen answers and let the learner change each one.
- **E04-REQ-08 — All answers needed:** WHILE a question has no answer, the quiz shall not offer "Nộp bài".
- **E04-REQ-09 — First attempt order:** WHEN a learner takes the quiz of a lesson for the first time, the quiz shall show questions and answers in the teacher's order.
- **E04-REQ-10 — Later attempts shuffled:** WHEN a learner with a submitted attempt starts the quiz again, the quiz shall shuffle the questions and the answers of each question.
- **E04-REQ-11 — Leaving the lesson:** WHEN a learner leaves the lesson before submitting, the learner app shall drop the chosen answers and record no attempt.

**Submitting and grading**
- **E04-REQ-12 — Server grading:** WHEN a learner submits a quiz, the server shall grade it as correct answers divided by total questions (BR-09, BR-10).
- **E04-REQ-13 — Every attempt kept:** The system shall keep every submitted attempt with its own copy of questions, answers, correct answers and explanations (BR-10).
- **E04-REQ-14 — No connection at submit:** IF submitting fails, THEN the quiz shall say so and keep every chosen answer for another tap on "Nộp bài".
- **E04-REQ-15 — One submission counts once:** IF the same submission reaches the server twice, THEN the server shall record one attempt and return the same result.
- **E04-REQ-16 — Questions changed meanwhile:** IF the teacher changed the lesson's questions after the learner started, THEN the server shall refuse the submission and record no attempt.
- **E04-REQ-17 — Restart after a change:** WHEN the server refuses a submission for changed questions, the quiz shall show "Câu hỏi vừa được cập nhật" and restart with the new questions.
- **E04-REQ-18 — No access, no quiz:** IF a learner submits for a locked lesson or without course access, THEN the server shall refuse it (BR-06, BR-14, INV-4).
- **E04-REQ-19 — Answers never leak:** IF a learner requests a correct answer that belongs to no own submitted attempt, THEN the server shall refuse it (BR-09).

**Result and completion**
- **E04-REQ-20 — Pass completes the lesson:** WHEN a submission reaches 80% or more, the server shall record the lesson completion, which opens the next lesson (BR-11, BR-14).
- **E04-REQ-21 — Exact pass limit:** The server shall compare the exact ratio of correct answers with 80%, without rounding.
- **E04-REQ-22 — Scores rounded down:** The learner app, the admin website and the Excel file shall show scores as whole percentages, rounded down.
- **E04-REQ-23 — Celebration:** WHEN a learner completes a lesson by passing its quiz, the learner app shall show the celebration screen (S09).
- **E04-REQ-24 — Course finished:** WHEN that pass completes the last uncompleted published lesson of the course, the celebration shall say "Chúc mừng bạn đã hoàn thành khoá học!".
- **E04-REQ-25 — Pass again:** WHEN a learner passes the quiz of an already completed lesson, the learner app shall show the result without the celebration.
- **E04-REQ-26 — Not passed:** WHEN a submission stays below 80%, the learner app shall show the score, the 80% limit, "Làm lại" and "Xem lại bài học".
- **E04-REQ-27 — Answer review:** WHEN a learner opens the review of a submitted attempt, the learner app shall show Đúng or Sai, the correct answer and the explanation per question.
- **E04-REQ-28 — Unlimited retakes:** The learner app shall let a learner retake a quiz any number of times, also after passing.
- **E04-REQ-29 — Best score never drops:** WHEN a later attempt scores lower, the system shall keep the best score and the completion (BR-10, BR-11).
- **E04-REQ-30 — Quiz already tried:** WHILE a lesson has an attempt, the Kiểm tra step shall show the best score, "Xem lại bài làm gần nhất" and "Làm lại".
- **E04-REQ-31 — Best score in the lesson list:** The course page shall show the best score on each lesson the learner has attempted.
- **E04-REQ-32 — Edits keep results:** WHEN a teacher edits or deletes questions, the system shall keep earlier attempts, best scores and completions unchanged.
- **E04-REQ-33 — Quiz added later:** WHILE a lesson completed earlier has a quiz without an attempt, the lesson shall stay completed and offer the quiz (BR-11).
- **E04-REQ-34 (OKR-5) — Quiz events:** WHEN a learner starts or submits a quiz, the learner app shall track one event with the account id only.

**Lớp overview**
- **E04-REQ-35 — Open a Lớp:** WHEN a teacher selects a Lớp in the Lớp list (A08), the admin website shall open its overview (A09).
- **E04-REQ-36 — Summary numbers:** The Lớp overview shall show how many learners it has and how many are Đang học, Chậm tiến độ and Chưa đổi mật khẩu.
- **E04-REQ-37 — Learner row:** The Lớp overview shall show for each learner the current lesson, progress x/y, latest quiz score, last study date and status.
- **E04-REQ-38 — Failed score marked:** WHILE the latest quiz score is below 80%, the Lớp overview shall add "chưa đạt" to it.
- **E04-REQ-39 — Last study date:** The system shall take the latest lesson completion or submitted quiz in the Lớp's course as the last study date, passed or not.
- **E04-REQ-40 — Slowest first:** The Lớp overview shall list learners without study for the longest time first, and finished, expired or locked learners last.
- **E04-REQ-41 — Studying:** WHILE a learner studied in the last 7 days or joined the Lớp less than 7 days ago, the Lớp overview shall show "Đang học".
- **E04-REQ-42 — Falling behind:** WHILE a learner has not studied for 7 days or more, the Lớp overview shall show "Chậm tiến độ".
- **E04-REQ-43 — Never studied:** IF a learner has never studied in the course, THEN the system shall count the days from the enrollment date.
- **E04-REQ-44 — Password not set:** WHILE a learner must still set a password, the Lớp overview shall show "Chưa đổi mật khẩu" instead of a study status.
- **E04-REQ-45 — Finished:** WHILE a learner has completed every published lesson, the Lớp overview shall show "Đã học xong" and never "Chậm tiến độ".
- **E04-REQ-46 — Expired:** WHILE a learner's access end date has passed, the Lớp overview shall show "Hết hạn" instead of any other status.
- **E04-REQ-47 — Access ending soon:** WHILE a learner's access ends within 7 days, the Lớp overview shall mark the end date in that learner's row.
- **E04-REQ-48 — Extend from the row:** WHEN a teacher confirms a new end date through "Gia hạn", the system shall change that learner's access end date in this Lớp.
- **E04-REQ-64 — Locked account:** WHILE a learner with unexpired access has a locked account, the Lớp overview shall show "Đã khoá" and never "Chậm tiến độ".
- **E04-REQ-49 — Empty Lớp:** WHILE a Lớp has no learner, the Lớp overview shall say so and offer "Thêm học viên vào lớp".

**Learner detail**
- **E04-REQ-50 — Progress per course:** The learner detail page (A07) shall list, per enrolled course, each published lesson with done state, completion date, best score and number of attempts.
- **E04-REQ-51 — Lesson without a quiz:** WHILE a lesson has no attempt, the learner detail page shall show "—" as its best score.
- **E04-REQ-52 — Edit full name:** WHEN a teacher saves a new full name for a learner, the system shall change the name and log the admin and action.
- **E04-REQ-53 — Empty name:** IF the new full name is empty, THEN the admin website shall refuse the save with a field error.

**Excel export**
- **E04-REQ-54 — Export a Lớp:** WHEN a teacher taps "Xuất Excel", the admin website shall download one .xlsx file for that Lớp.
- **E04-REQ-55 — Summary sheet:** The first sheet shall hold one row per learner with name, username, phone, current lesson, progress, latest score, last study date, end date and status.
- **E04-REQ-56 — Score sheet:** The second sheet shall hold one row per learner and one column per published lesson with the best score in percent.
- **E04-REQ-57 — Cells without a score:** The second sheet shall show "Đã học" for a completed lesson without an attempt and an empty cell for a lesson neither completed nor attempted.
- **E04-REQ-58 — Every learner included:** The Excel file shall contain every learner enrolled in the Lớp, including expired ones, whichever page the table shows.
- **E04-REQ-59 — Same numbers everywhere:** The Excel file, the Lớp overview and the learner detail page shall show the same values for the same learner.
- **E04-REQ-60 — Export fails:** IF the export fails, THEN the admin website shall say so and download no partial file.

**Access and acceptance**
- **E04-REQ-61 — Teachers' own center only:** IF a learner or an admin of another center requests this progress data, THEN the server shall refuse it.
- **E04-REQ-62 (OKR-4) — Completions per month:** The completion records shall let anyone count the learners who completed at least 3 lessons in their first month.
- **E04-REQ-63 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark HV-05 (best score), HV-09, HV-10, QT-09 and the name edit of QT-10 as passed or failed.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | A learner passes a quiz and opens the next lesson | E04-REQ-01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34 | BR-06, INV-4, BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a, INV-3 | OKR-4, OKR-5 |
| **2** | A teacher follows a Lớp and exports its progress | E04-REQ-35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 64, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63 | BR-10, BR-11, BR-12, INV-4 | OKR-1, OKR-4 |

## Done when

- A learner passes a quiz at 80% or more, the next lesson opens, and the cohort overview shows it.
- Database tests prove a learner cannot read correct answers before submission (BR-09).
- The admin exports a cohort's progress to Excel, and its numbers match the cohort overview.

## Boundaries

- Non-goal: leaderboard and certificates.
- Non-goal: statistics per question, and the learner's chosen answers in the admin website; the attempts are kept, so both can come later.
- Non-goal: images or audio in questions, time limits, waiting time between attempts.
- Non-goal: sending events to PostHog and dashboards (epic-product-analytics); this epic only calls `track()`.
- Non-goal: "Đã học xong" for lessons without a quiz, the completion record, the unlock rule and course progress; epic-learning-in-the-app builds them and this epic reuses them (Thành, 2026-12-23).

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Decision: 2026-12-25 — A question can have an optional explanation, shown to the learner only after submission; the question editor gets a new field (Thành). The approved quiz mockup already shows one.
- Decision: 2026-12-25 — The first attempt keeps the teacher's order; later attempts shuffle questions and answers, so learners cannot pass by remembering positions (Thành). Teachers should avoid answers such as "Cả A và B".
- Decision: 2026-12-25 — Correct answers appear after the whole quiz is submitted, not after each question as mockup S1-quiz shows (EXPERIENCE.md, BR-09).
- Decision: 2026-12-25 — The latest attempt can be reviewed at any time from the Kiểm tra step (Thành).
- Decision: 2026-12-25 — Only a lesson completion or a submitted quiz counts as study; opening a lesson, watching a video or reviewing words does not (Thành). A learner who only watches videos therefore shows as "Chậm tiến độ".
- Decision: 2026-12-25 — 7 days without study means "Chậm tiến độ" (Thành).
- Decision: 2026-12-25 — The Excel file has a summary sheet and a score sheet per lesson, and holds the phone number (Thành).
- Decision: 2026-12-25 — Editing a learner's name (QT-10) is built here, because the sign-in epic left it without a screen (Thành). Correction: the edit exists since PR #29; only the log row is missing.
- Decision: 2026-12-25 — Two stories in one lane: story 2 shows the scores that story 1 creates, and story 1 holds the highest risk. Excel is not a separate story because it uses the same data as the overview (Thành).
- Decision: 2026-12-25 — No epic PRD and no separate UX step: the main screens have approved mockups (S1-quiz, S1-quizq, S1-pass, Admin-cohort); the progress table of A07 uses the shared admin table (Thành).
- Decision: 2026-12-25 — An `arch-epic` with Winston in a separate thread comes before the build (Thành).
- Decision: 2026-12-25 — Thành reviews both stories once at the end, then one merge.
- Decision: 2026-12-25 — The Lớp overview shows one status per learner, checked in this order: Hết hạn, Đã khoá, Chưa đổi mật khẩu, Đã học xong, Chậm tiến độ, Đang học (Thành). A learner with a reset password shows "Chưa đổi mật khẩu" until a new one is set.
- Decision: 2026-12-25 — A learner who joined less than 7 days ago and has not studied shows "Đang học" (Thành).
- Decision: 2026-12-25 — Removed enrollments and anonymized accounts do not appear in the Lớp overview or the Excel file (Thành).
- Decision: 2026-12-25 — Only a change of a question text, an answer or the correct answer, or an added or deleted question, makes a learner restart the quiz. An explanation edit or a new order does not (Thành, arch-epic).
- Decision: 2026-12-25 — A corrected answer key does not regrade earlier attempts (Thành, arch-epic).
- Decision: 2026-12-25 — A failed result shows the correct answers and explanations, although a learner can guess once and then pass (Thành, arch-epic).
- Decision: 2026-12-25 — A locked account shows "Đã khoá", stands last and stays in the learner count and the Excel file (Thành, arch-epic).
