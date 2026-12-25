---
id: 1
type: story
title: "A learner passes a quiz and opens the next lesson"
parent: epic-quizzes-progress-monitoring
covers: [E04-REQ-01, E04-REQ-02, E04-REQ-03, E04-REQ-04, E04-REQ-05, E04-REQ-06, E04-REQ-07, E04-REQ-08, E04-REQ-09, E04-REQ-10, E04-REQ-11, E04-REQ-12, E04-REQ-13, E04-REQ-14, E04-REQ-15, E04-REQ-16, E04-REQ-17, E04-REQ-18, E04-REQ-19, E04-REQ-20, E04-REQ-21, E04-REQ-22, E04-REQ-23, E04-REQ-24, E04-REQ-25, E04-REQ-26, E04-REQ-27, E04-REQ-28, E04-REQ-29, E04-REQ-30, E04-REQ-31, E04-REQ-32, E04-REQ-33, E04-REQ-34]
okrs: [OKR-4, OKR-5]
invariants: [BR-06, INV-4, BR-09, BR-10, BR-11, BR-12, BR-14, BR-14a, INV-3]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-quizq.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-quiz.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-pass.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png
after: ["3.3"]
refined: true
hitl: false
risk: high
---

# A learner passes a quiz and opens the next lesson

## Description

A learner takes the quiz at the end of a lesson, sees the graded result with explanations, retakes it when needed, and a pass opens the next lesson.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-06`, `INV-4`, `BR-09`, `BR-10`, `BR-11`, `BR-12`, `BR-14`, `BR-14a`, `INV-3`.
- Must not change: "Đã học xong" for lessons without a quiz, the unlock rule, and the teacher's preview, which still writes no learning record.
- Replaces the text "Phần kiểm tra sẽ có trong bản sau" (E03-REQ-27).
- Must not build here: the Lớp overview, learner progress for teachers and Excel (story 2).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E04-REQ-01 | Save a question with and without an explanation | Text stored; empty one accepted | Component and database test |
| E04-REQ-03 | A learner loads the lesson content before submitting | No explanation and no correct answer in the response | Database test, negative |
| E04-REQ-06 | Skip questions 2 and 4 of 5 | After question 5, questions 2 and 4 come back | Component test |
| E04-REQ-08 | One question unanswered | No "Nộp bài"; a direct submission is refused | Component and database test |
| E04-REQ-10 | First attempt, then second attempt | Teacher's order first; then another order, graded correctly | Unit and database test |
| E04-REQ-14 | Turn the network off, tap "Nộp bài", turn it on, tap again | Message shown, answers kept, one attempt recorded | Automated test |
| E04-REQ-15 | Send the same submission twice | One attempt, same result twice | Database test |
| E04-REQ-16 | The teacher edits, adds or deletes a question during the quiz | Submission refused, no attempt, quiz restarts with a message | Database and component test |
| E04-REQ-18 | Submit for a locked lesson and after the access end date | Both refused, nothing recorded | Database test, negative |
| E04-REQ-19 | Request answer keys and another learner's attempt directly | Refused | Database test, negative |
| E04-REQ-20 | 4 of 5 correct; 3 of 5 correct | Completed and next lesson open; not completed | Database test |
| E04-REQ-21 | 39 of 49 correct (79.59%) | Not passed | Unit and database test |
| E04-REQ-22 | 39 of 49 correct (79.59%) | Shows 79% | Unit test |
| E04-REQ-24 | Pass the quiz of the last uncompleted lesson | Course-finished text, no "Học bài tiếp theo" | Component test |
| E04-REQ-29 | Score 90%, then 40% | Best score 90%, lesson still completed | Database test |
| E04-REQ-30 | Close the app after an attempt, open the step again | Best score, latest attempt review, "Làm lại" | Component test |
| E04-REQ-32 | Delete a question after an attempt | Score and attempt review unchanged | Database test |
| E04-REQ-34 | Start and submit a quiz | One event each, account id only | Unit test |

Verify: On a phone, a learner fails a quiz, reads the explanations, retakes it in a new order, passes with 80% or more and sees the next lesson open with the best score on the list.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/epic-quizzes-progress-monitoring.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-9, AD-11, AD-12)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md (AD-35, AD-36, AD-37, AD-40, AD-42)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-29, AD-30)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring/arch-epic-quizzes-progress-monitoring.md (AD-43 to AD-48)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #interaction-rules
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-quizq.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-quiz.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-pass.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png

## Notes

- Decision: 2026-12-25 — An explanation edit or a new question order does not refuse a submission (Thành).
- Decision: 2026-12-25 — The question editor tells the teacher not to name answer letters (A, B, C, D) in an explanation, because later attempts are shuffled.
- Decision: 2026-12-25 — A pass on a lesson completed earlier, also by "Đã học xong", shows the result without the celebration (Thành).
- High-risk extra check: a learner account calls the server directly for answer keys, explanations and other learners' attempts.
