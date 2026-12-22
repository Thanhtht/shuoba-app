---
id: 1
type: story
title: "A teacher writes a course with lessons and notes and previews it"
parent: epic-course-content
covers: [E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09, E02-REQ-10, E02-REQ-11, E02-REQ-12, E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16, E02-REQ-17, E02-REQ-18, E02-REQ-19, E02-REQ-20, E02-REQ-21, E02-REQ-22, E02-REQ-23, E02-REQ-24, E02-REQ-60, E02-REQ-61, E02-REQ-63]
okrs: [OKR-1]
invariants: [BR-06, BR-13, BR-14a]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png
after: [epic-sign-in-accounts-cohorts]
refined: true
hitl: false
risk: high
---

# A teacher writes a course with lessons and notes and previews it

## Description

A teacher creates and orders lessons in a course, writes notes with images, previews a lesson as a learner, and publishes or hides it. The lesson view built for the preview is the one the learner app reuses later.

## Requirements

**Courses**
- **E02-REQ-01 — Course list:** The admin website shall list the center's courses in display order with name, short description and status (A01).
- **E02-REQ-02 — Edit course:** WHEN a teacher saves a course's name, short description or display order, the system shall apply the change at once.
- **E02-REQ-03 — Hide course:** WHEN a teacher confirms hiding a course, the system shall stop offering it for new Lớp.
- **E02-REQ-04 — Hidden course keeps learners:** WHILE a course is hidden, the system shall keep access for enrolled learners until their access end date.
- **E02-REQ-05 — No course delete:** The admin website shall offer hide and show for a course, never delete (BR-13).

**Lessons**
- **E02-REQ-06 — Create lesson:** WHEN a teacher saves a new lesson name, the system shall add the lesson as a draft at the end of the course.
- **E02-REQ-07 — Lesson list:** The admin website shall list a course's lessons in order with counts of videos, words and questions, and status (A02).
- **E02-REQ-08 — Learners see published only:** The system shall give learners only published lessons and the content of published lessons.
- **E02-REQ-09 — Publish:** WHEN a teacher confirms "Đăng bài", the system shall make the lesson visible to learners of that course.
- **E02-REQ-10 — Empty lesson:** IF a lesson has no video, vocabulary or notes, THEN the system shall refuse to publish it and say why.
- **E02-REQ-11 — Hide and show lesson:** WHEN a teacher confirms hiding or showing a published lesson, the system shall apply it at once and keep its content.
- **E02-REQ-12 — No return to draft:** The system shall never return a published or hidden lesson to draft.
- **E02-REQ-13 — Delete draft:** WHEN a teacher confirms deleting a lesson that was never published, the system shall delete the lesson with its content and files.
- **E02-REQ-14 — Keep published lesson:** IF a lesson was ever published, THEN the system shall refuse to delete it and offer hide (BR-13).
- **E02-REQ-15 — Reorder lessons:** WHEN a teacher changes the lesson order, the system shall save the new order for learners and teachers.
- **E02-REQ-16 — Edits go live:** WHEN a teacher saves a change in a published lesson, the system shall show it to learners at once.
- **E02-REQ-17 — Last content stays:** IF a change would leave a published lesson without video, vocabulary and notes, THEN the system shall refuse it and suggest hiding.

**Notes**
- **E02-REQ-18 — Notes format:** The admin website shall let a teacher write one notes page per lesson with bold, small headings, lists and images.
- **E02-REQ-19 — Paste from Word:** WHEN a teacher pastes formatted text, the notes editor shall keep the supported formats and drop all others.
- **E02-REQ-20 — Notes images:** WHEN a teacher adds a JPG or PNG image, the admin website shall shrink it for phone screens before storing it.
- **E02-REQ-21 — Wrong image:** IF an image is not JPG or PNG, THEN the admin website shall refuse it and say why.
- **E02-REQ-63 — Notes changed by another teacher:** IF another teacher saved the notes after this teacher opened them, THEN the admin website shall offer to view the newer notes or overwrite them.

**Preview**
- **E02-REQ-22 — Preview as learner:** WHEN a teacher taps "Xem như học viên", the admin website shall show the lesson in a phone frame as learners will see it.
- **E02-REQ-23 — Preview any status:** The admin website shall offer the preview for draft, published and hidden lessons.
- **E02-REQ-24 — Preview leaves no trace:** WHILE a teacher previews a lesson, the system shall write no learning record.

**Access and records**
- **E02-REQ-60 — Center separation:** The system shall let teachers read and change content of their own center only (AD-17).
- **E02-REQ-61 — Audit log:** WHEN a teacher publishes, hides, shows or deletes a lesson, or hides or shows a course, the system shall log the teacher and action.

## Invariants & Boundaries

- Binding invariants: `BR-06` (course access), `BR-13` (no hard delete of learning data), `BR-14a` (inserted lessons).
- Must not build here: learner app screens, watermark and unlock order (epic-learning-in-the-app); quiz submission, completion and progress (epic-quizzes-progress-monitoring).
- Must not change: `can_access_course` stays the only course access rule (AD-6).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-08 | A draft, a published and a hidden lesson in one course; the learner asks for all three | Only the published lesson is returned | Database test |
| E02-REQ-04 | Teacher hides a course that Lớp K1 studies | Course missing from the new Lớp form; a K1 learner still opens it | Automated and database test |
| E02-REQ-10 | Publish a lesson with no content | Refused with the reason; status stays draft | Negative test |
| E02-REQ-17 | Delete the notes of a published notes-only lesson | Refused; the page suggests hiding | Negative test |
| E02-REQ-13 | Delete a never-published lesson; delete a hidden lesson | First is gone with its files; second refused | Database test |
| E02-REQ-19 | Paste text with bold, a table and red color | Bold kept; table layout and color dropped | Automated test |
| E02-REQ-21 | Add a GIF | Refused with the reason | Negative test |
| E02-REQ-24 | Preview a draft lesson to the end | No learning record exists | Database test |
| E02-REQ-60 | A teacher of center B reads or edits center A lessons | Nothing returned; change refused | Database test |
| E02-REQ-61 | Publish then hide a lesson | Two rows name the teacher and action | Database test |
| E02-REQ-63 | Two teachers open the same notes; the second saves after the first | The second sees the warning and both choices; nothing is lost silently | Automated test |

Verify: Thành, as a teacher, adds two lessons to a course, writes notes with a picture, previews them in the phone frame, publishes the first, swaps their order, then hides one and sees each status in the list.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-6, AD-10, AD-15, AD-17)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-27, AD-28, AD-31, AD-32)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #key-flows (Cô Hà prepares a course)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-list.png, Admin-form.png, Main.png

## Notes

- Decision: 2026-12-22 — No new screen design step: A01–A03 are built from EXPERIENCE.md, DESIGN.md and the admin mockups (Thành approved the split).
- High-risk extra check: run the learner-access database tests again after every later story of this epic.
