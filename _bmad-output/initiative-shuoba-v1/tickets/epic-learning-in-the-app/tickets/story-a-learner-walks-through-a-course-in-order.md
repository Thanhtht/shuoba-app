---
id: 1
type: story
title: "A learner walks through a course in order"
parent: epic-learning-in-the-app
covers: [E03-REQ-01, E03-REQ-02, E03-REQ-03, E03-REQ-04, E03-REQ-05, E03-REQ-06, E03-REQ-07, E03-REQ-08, E03-REQ-09, E03-REQ-10, E03-REQ-11, E03-REQ-12, E03-REQ-13, E03-REQ-14, E03-REQ-15, E03-REQ-16, E03-REQ-17, E03-REQ-18, E03-REQ-19, E03-REQ-20, E03-REQ-21, E03-REQ-22, E03-REQ-23, E03-REQ-24, E03-REQ-25, E03-REQ-26, E03-REQ-27, E03-REQ-28, E03-REQ-29, E03-REQ-30, E03-REQ-31, E03-REQ-32, E03-REQ-33]
okrs: [OKR-3]
invariants: [BR-06, INV-4, INV-1, BR-11, BR-12, BR-14, BR-14a, INV-3]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-switch.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-vocab.png
after: ["1.4", "2.4"]
refined: true
hitl: false
risk: high
---

# A learner walks through a course in order

## Description

A learner opens a course, studies words and notes lesson by lesson, taps "Đã học xong", and sees the next lesson open and the progress grow.

## Requirements

**Course page**
- **E03-REQ-01 — Course page first:** WHEN an enrolled learner opens the app, the learner app shall show the course page (S04) of the course last chosen on this phone.
- **E03-REQ-02 — No course chosen yet:** IF no course was chosen on this phone, THEN the learner app shall show the active course the learner was enrolled in most recently.
- **E03-REQ-03 — Switch course:** WHEN a learner picks a course in the switcher (S03), the learner app shall show that course and remember it on this phone.
- **E03-REQ-04 — Switcher content:** The course switcher shall list every enrollment with course name, Lớp, access end date and progress, and mark expired ones "Hết hạn".
- **E03-REQ-05 — Course progress:** The course page shall show "Đã học x/y bài", counting published lessons only (BR-12).
- **E03-REQ-06 — Lesson path:** The course page shall list published lessons in order, each marked done, open or locked, with the current lesson highlighted.
- **E03-REQ-07 — Continue card:** WHEN a learner taps "Học tiếp", the learner app shall open the lesson right after the furthest completed lesson.
- **E03-REQ-08 — All lessons done:** WHILE every published lesson of the course is completed, the course page shall show "Bạn đã học hết {n} bài. Ôn lại từ vựng nhé".
- **E03-REQ-09 — Locked lesson hint:** WHEN a learner taps a locked lesson, the learner app shall show "Học xong Bài {n} để mở bài này".
- **E03-REQ-10 — Course without lessons:** IF a course has no published lesson, THEN the course page shall say that the course has no lesson yet.
- **E03-REQ-11 — Access messages stay:** The course page shall keep the expired, ending-soon and no-course messages of the sign-in epic.

**Lessons in order**
- **E03-REQ-12 — Unlock rule:** The system shall open every published lesson up to and including the one right after the learner's furthest completed lesson (BR-14).
- **E03-REQ-13 — First lesson:** The system shall keep the first published lesson of a course open for every learner with access (BR-14).
- **E03-REQ-14 — Locked on the server:** IF a learner requests the content or a file of a locked lesson, THEN the server shall refuse it.
- **E03-REQ-15 — Lesson inserted earlier:** WHEN a teacher publishes a lesson before a learner's furthest completed lesson, the system shall open it and keep the learner's open lessons open (BR-14a).
- **E03-REQ-16 — Lesson inserted next:** WHEN a teacher publishes a lesson right after a learner's furthest completed lesson, the system shall lock later uncompleted lessons (BR-14a).
- **E03-REQ-17 — Draft and hidden lessons:** The system shall leave draft and hidden lessons out of course progress and the unlock order.

**Completion**
- **E03-REQ-18 — Done button:** WHILE a lesson without questions is not completed, the last step of the lesson shall show the button "Đã học xong".
- **E03-REQ-19 — Mark as done:** WHEN a learner taps "Đã học xong" and confirms, the server shall record one lesson completion with its date (BR-11).
- **E03-REQ-20 — Completion is permanent:** The system shall keep a completion when the lesson is hidden, moved, edited or given questions, and offer no undo (BR-11).
- **E03-REQ-21 — Next lesson button:** WHILE a completed lesson has a following open lesson, the lesson screen shall show "Bài tiếp theo".
- **E03-REQ-22 — Lesson with questions:** IF a learner requests "Đã học xong" for a lesson with questions or a locked lesson, THEN the server shall refuse it.
- **E03-REQ-23 — Completion not saved:** IF saving a completion fails, THEN the learner app shall say so and keep the "Đã học xong" button.

**Lesson screen**
- **E03-REQ-24 — Step order:** The lesson screen shall show the steps Video, Từ vựng, Ghi chú, Kiểm tra in this order and hide steps without content.
- **E03-REQ-25 — Free choice of step:** WHEN a learner taps a step, the lesson screen shall open it, whichever steps the learner finished before.
- **E03-REQ-26 — Continue button:** WHEN a learner taps "Tiếp tục", the lesson screen shall open the next step and mark the left step with ✓ on this phone.
- **E03-REQ-27 — Quiz not ready:** WHILE quizzes are not built, the Kiểm tra step shall show "Phần kiểm tra sẽ có trong bản sau" to learners.
- **E03-REQ-28 — Reopen a lesson:** The learner app shall let a learner open a completed lesson any number of times.
- **E03-REQ-29 — Hear a word:** WHEN a learner taps a word card or its audio button, the learner app shall play that word's audio file from the start.
- **E03-REQ-30 — Word without audio:** WHILE a word has no audio file, the word card shall show the word, a disabled audio button and the reason.
- **E03-REQ-31 — Read notes:** The Ghi chú step shall show bold text, small headings, lists and images as the teacher wrote them.
- **E03-REQ-32 — No connection:** WHILE the phone has no connection, the learner app shall show the offline bar and still open its own screens.
- **E03-REQ-33 (OKR-3) — Study events:** WHEN a learner opens a course, opens a lesson or completes a lesson, the learner app shall track one event with the account id only.

## Invariants & Boundaries

- Binding invariants: `BR-06`, `INV-4`, `INV-1`, `BR-11`, `BR-12`, `BR-14`, `BR-14a`, `INV-3`.
- Must not change: the teacher's preview still writes no learning record (E02-REQ-24) and shows the same step order.
- Must not build here: watermark, full screen and resume (story 2), word review (story 3), quizzes and best scores (epic-quizzes-progress-monitoring).
- The tab bar shows "Ôn từ vựng" only from story 3.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-03 | Pick another course, close and reopen the app | The picked course opens | Automated test |
| E03-REQ-05 | 12 published, 1 hidden, 1 draft lesson; 3 completed | "Đã học 3/12 bài" | Database test |
| E03-REQ-12 | Lessons 1–3 completed | Lessons 1–4 open, lesson 5 onwards locked | Database test |
| E03-REQ-14 | Request content and a file of lesson 5 directly | Both refused | Database test, negative |
| E03-REQ-15 | Publish a lesson between 1 and 2 after 1–3 are completed | New lesson open; lesson 4 stays open | Database test |
| E03-REQ-16 | Publish a lesson between 3 and 4 after 1–3 are completed | New lesson open; old lesson 4 locked | Database test |
| E03-REQ-19 | Tap twice quickly, then confirm | One completion with its date; the next lesson opens | Automated and database test |
| E03-REQ-20 | Hide, show, move the lesson, then add a question | The lesson is still completed | Database test |
| E03-REQ-22 | Request completion of a lesson with questions and of a locked lesson | Both refused, nothing recorded | Database test, negative |
| E03-REQ-23 | Turn the network off, then confirm | Message shown, button stays, works after the network returns | Automated test |
| E03-REQ-24 | Lesson with every kind of content; lesson with notes only | Four steps in order; one step | Component test |
| E03-REQ-32 | Open the installed app without network | App screens open with the offline bar | Browser test |
| E03-REQ-33 | Open a course and a lesson, complete the lesson | One event each, account id only | Unit test |

Verify: On a phone, a learner finishes lesson 1 without a quiz and sees lesson 2 open and the progress grow; lesson 3 stays locked and shows the hint.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-5, AD-6, AD-7, AD-9, AD-12, AD-13)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md (AD-35, AD-36, AD-37, AD-40, AD-41, AD-42)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-27, AD-31)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #interaction-rules
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-switch.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-vocab.png

## Notes

- Decision: 2026-12-24 — Without network the app keeps the learner signed in and shows the offline bar and "Thử lại"; it keeps no lesson content on the phone (Thành). Today the app shows the login screen instead; fix this here.
- Decision: 2026-12-24 — Moving a completed lesson later opens every lesson before it, without a warning to the teacher (Thành).
- Settled by the technical design (`is_next`): with an earlier inserted lesson still open, "Học tiếp" opens the lesson after the furthest completed one; when none follows, it opens the first uncompleted lesson.
- Assumption: the course page message for a course without lessons follows the empty-state style of EXPERIENCE.md.
- Decision: 2026-12-23 — "Đã học xong" can be tapped at any time after one confirmation; watching the videos is not a condition (Thành).
- Carried over: run the end-to-end test in CI against a local Supabase (course content retrospective, action A3).
- High-risk extra check: a learner account calls the server directly for a locked lesson's content, files and completion.
