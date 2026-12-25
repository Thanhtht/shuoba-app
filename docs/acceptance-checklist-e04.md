# E04 acceptance checklist: quizzes, progress and monitoring

Marks each function of the client BRD (`docs/client-input/shuoba-brd-v1.md`, section 4) that epic E04 delivers as **Passed**, **Failed** or **Not run** (E04-REQ-63, OKR-1).

- **Automated:** Vitest (admin 245 tests, learner and lesson-view as in story 1) and pgTAP. pgTAP ran on a full local Supabase: 17 files; `16_quizzes` (57 tests, story 1) and `17_cohort_progress` (63 tests, story 2) all passed, and so did the 15 older files.
- **Walk-through:** 2026-12-25, a scripted browser (Chromium) on the real learner and admin code against a full local Supabase (database, no Edge Functions). Two teacher tabs and one learner phone-size tab were open in one visit. The learner failed a quiz, retook it and passed it; the teacher saw each change in the Lớp overview, on the learner's page and in the Excel file, renamed the learner in one tab while the overview stayed open in the other, and extended another learner's access from the overview. The sessions were set directly, so the login screens were **not** part of this walk.
- **Live:** a person on the deployed development site. Not yet done: migrations 15 and 16 are not on the development project until `deploy-dev.yml` runs.

| BRD | Function | Result | Evidence | Still to check by a person |
|-----|----------|--------|----------|----------------------------|
| HV-05 | Lesson list shows done lessons and the best quiz score | Passed | Walk-through: course page showed "Đã học" and "Cao nhất 100%" on lessons 1 and 2, and no score on lessons without an attempt; pgTAP `16` | None |
| HV-09 | Quiz: submit only when every question is answered, score after submitting, correct and wrong answers marked, unlimited retakes | Passed | Story 1 tests (Vitest `quiz.test.tsx`, `quiz-view.test.tsx`, pgTAP `16`) and pictures in `ui-check/e04-story1`; this walk: 33% result, retake, 100% result, 3 attempts counted. Colour of answers was **not re-checked** in this walk | A phone, once |
| HV-10 | Lesson completes itself when the quiz is passed with 80% or more; a failed try completes nothing | Passed | Walk-through: lesson 2 stayed open after 33%, completed after the retake; the teacher's page showed the completion date; pgTAP `16` | None |
| QT-09 | Teacher sees progress per course: lessons done, completion date, best score | Passed | Walk-through: learner page showed lesson 1 and 2 done with date, best 100% and 1 and 2 attempts, lessons 3 and 4 not done with "—"; pgTAP `17` | None |
| QT-10 | Edit a learner's full name (the name edit existed since PR #29; this epic adds the log row and the empty-name message) | Passed | Walk-through: empty name shows "Hãy nhập họ và tên." and cannot be saved; new name shown in the overview and the file; audit page lists "Sửa họ tên"; pgTAP `17` (log holds ids only) | None |
| (new) A09 | Lớp overview: counts, slowest first, statuses, "Gia hạn", empty Lớp | Passed | Walk-through and pgTAP `17` (every status and the order); Vitest `cohort-overview.test.tsx` | Thành's look at the screen |
| (new) Excel | Export of a Lớp, two sheets | Passed in a Python reader | Walk-through: file with 15 learners on both sheets, phone numbers as text, scores as numbers, dates as dates; Vitest `cohort-excel.test.ts` | Open the file in Excel or Google Sheets once |

## Not run

- Real iPhone and cheap Android phone for the quiz.
- Login through the real `auth-login` function in this walk, and `deploy-dev.yml` for migrations 15 and 16.
- The Playwright end-to-end specs in `apps/admin/e2e` and `apps/learner/e2e` (need the E2E variables in CI).
- The Capacitor Android and iOS test builds.
- Opening the Excel file in Microsoft Excel or Google Sheets.

## Findings of the walk

- The overview table shows 10 learners per page. A learner who has just studied moves to the bottom, so the teacher sometimes has to go to the next page to find them; the table is ordered slowest first on purpose (E04-REQ-40).
- "Xuất Excel" loads the numbers again before writing the file, and the page shows the same new numbers, so a stale tab cannot export old values (E04-REQ-59).
