---
id: 2
type: story
title: "A teacher follows a Lớp and exports its progress"
parent: epic-quizzes-progress-monitoring
covers: [E04-REQ-35, E04-REQ-36, E04-REQ-37, E04-REQ-38, E04-REQ-39, E04-REQ-40, E04-REQ-41, E04-REQ-42, E04-REQ-43, E04-REQ-44, E04-REQ-45, E04-REQ-46, E04-REQ-47, E04-REQ-48, E04-REQ-49, E04-REQ-64, E04-REQ-50, E04-REQ-51, E04-REQ-52, E04-REQ-53, E04-REQ-54, E04-REQ-55, E04-REQ-56, E04-REQ-57, E04-REQ-58, E04-REQ-59, E04-REQ-60, E04-REQ-61, E04-REQ-62, E04-REQ-63]
okrs: [OKR-1, OKR-4]
invariants: [BR-10, BR-11, BR-12, INV-4]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-cohort.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
after: [1]
refined: true
hitl: false
risk: medium
---

# A teacher follows a Lớp and exports its progress

## Description

A teacher sees who falls behind in a Lớp, opens one learner's progress, corrects a name and exports the Lớp to Excel. This story closes the epic with a full walk-through.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-10`, `BR-11`, `BR-12`, `INV-4`.
- Must not change: the existing parts of the learner detail page, the enrollment rules and the Lớp list actions.
- Must not build here: product analytics (epic-product-analytics), statistics per question or a learner's chosen answers.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-36 | A Lớp with one learner in each status | Each number matches the rows | Database test |
| E04-REQ-39 | Failed quiz today, last completion 10 days ago; video opened today only | Today; unchanged | Database test |
| E04-REQ-40 | Learners idle 12, 9 and 0 days, one finished, one expired | Order 12, 9, 0, then finished and expired | Database test |
| E04-REQ-42 | Last study 6 and 7 days ago (UTC+7) | "Đang học"; "Chậm tiến độ" | Database test |
| E04-REQ-43 | Enrolled 3 and 8 days ago, password set, no study | "Đang học"; "Chậm tiến độ" | Database test |
| E04-REQ-45 | All lessons completed 30 days ago | "Đã học xong" | Database test |
| E04-REQ-64 | Locked learner idle for 12 days | "Đã khoá", listed last, not counted in "Chậm tiến độ" | Database test |
| E04-REQ-48 | New end date confirmed in the row | Date changed for this Lớp only, audit log row | Automated test |
| E04-REQ-50 | Learner with two courses, 3 attempts on lesson 2 | Both courses; lesson 2 shows best score and 3 attempts | Automated test |
| E04-REQ-52 | Save a new name; save an empty name | Changed and logged; field error | Automated test |
| E04-REQ-56 | Lessons with best score 90%, completed without a quiz, and neither completed nor attempted | "90%", "Đã học", empty | Unit test on the file |
| E04-REQ-58 | 24 learners, 7 shown on the page, 2 expired | 24 rows in both sheets | Automated test |
| E04-REQ-59 | One learner after a passed quiz | Same values in overview, detail and file | Browser walk-through |
| E04-REQ-61 | Learner account and admin of another center request the data | Both refused | Database test, negative |
| E04-REQ-62 | Sample completions over two months | Count of learners with 3 or more in their first month | Database query |
| E04-REQ-63 | Walk the whole epic as a learner and as a teacher | Checklist filled with evidence | Browser walk-through |

Verify: After a learner passes a quiz, the teacher sees the same progress, score and study date in the Lớp overview, on the learner's page and in both sheets of the Excel file.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/epic-quizzes-progress-monitoring.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-9, AD-11, AD-12)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md (AD-35, AD-36, AD-37, AD-40, AD-42)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-29, AD-30)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md (AD-43, AD-47, AD-49, AD-50)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #interaction-rules
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-cohort.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png

## Notes

- The name edit dialog exists since PR #29; this story adds the log row (E04-REQ-52).
- A Lớp has no start date, so the page header leaves out "Khai giảng" from the mockup.
- Decision: 2026-12-25 — No mockup exists for the progress table of A07; the builder uses the shared admin table, and Thành sees it in the epic review.
- Decision: 2026-12-25 — Status order, new learners, and removed or anonymized learners follow the epic's Notes (Thành).
