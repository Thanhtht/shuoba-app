---
id: 4
type: story
title: "A teacher writes the quiz and finishes a full lesson"
parent: epic-course-content
covers: [E02-REQ-53, E02-REQ-54, E02-REQ-55, E02-REQ-56, E02-REQ-57, E02-REQ-58, E02-REQ-59, E02-REQ-62]
okrs: [OKR-1]
invariants: [BR-09]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-quizq.png
after: [1, 2, 3]
refined: true
hitl: false
risk: medium
---

# A teacher writes the quiz and finishes a full lesson

## Description

A teacher writes multiple-choice questions, sees what they mean for passing, and previews a complete lesson with video, vocabulary, questions and notes.

## Requirements

**Questions**
- **E02-REQ-53 — Write question:** WHEN a teacher saves a question with text, 2–4 answers and one correct answer, the system shall add it to the lesson.
- **E02-REQ-54 — Invalid question:** IF a question has empty or equal answers, or no correct answer, THEN the admin website shall refuse it with a field error.
- **E02-REQ-55 — Manage questions:** WHEN a teacher edits, moves or confirms deleting a question, the system shall apply the change at once.
- **E02-REQ-56 — Answers stay hidden:** The system shall store correct answers apart from questions and refuse every learner request for them (BR-09).
- **E02-REQ-57 — Few questions reminder:** IF a teacher publishes a lesson with 1–4 questions, THEN the admin website shall say learners must answer all correctly to pass, then allow it.
- **E02-REQ-58 — No quiz reminder:** IF a teacher publishes a lesson without questions, THEN the admin website shall say learners only tap "Đã học xong", then allow it.
- **E02-REQ-59 — Remove last question:** IF a teacher deletes the last question of a published lesson, THEN the admin website shall confirm the lesson becomes one without a quiz.

**Access and records**
- **E02-REQ-62 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark QT-01 to QT-05 and QT-11 as passed or failed.

## Invariants & Boundaries

- Binding invariants: `BR-09` (server grading).
- Must not build here: quiz submission, grading and results (epic-quizzes-progress-monitoring). The preview shows questions without grading.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-53 | A question with 4 answers, one correct | Saved and shown in the preview without the answer | Automated test |
| E02-REQ-54 | Two equal answers; one answer only; no correct answer | Each refused with a field error | Negative test |
| E02-REQ-56 | A learner account asks for the correct answers | Nothing returned | Database test |
| E02-REQ-57 | Publish with 4 questions; then with 5 | Reminder shows; then no reminder | Automated test |
| E02-REQ-58 | Publish a lesson without questions | Reminder shows; publishing works | Automated test |
| E02-REQ-59 | Delete the only question of a published lesson | Confirmation names the consequence | Automated test |
| E02-REQ-62 | Epic end | Checklist marks QT-01 to QT-05 and QT-11 | Manual check |

Verify: Thành builds one full lesson with two videos, a word list, five questions and notes, walks through it with "Xem như học viên", and publishes it.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-9)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-29, AD-30)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #key-flows (Cô Hà prepares a course)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png, S1-quizq.png

## Notes

- Decision: 2026-12-22 — Questions are text only in v1: no images or audio.
- This story waits for stories 2 and 3 because its final check needs a complete lesson.
