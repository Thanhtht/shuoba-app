---
type: epic
title: "Course content in the admin website"
parent: initiative-shuoba-v1
covers: [CAP-3]
okrs: [OKR-1]
invariants: [BR-07, BR-08, BR-09, BR-13, BR-14a]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: [epic-sign-in-accounts-cohorts]
refined: true
risk: medium
---

# Course content in the admin website

## Description

Admins build courses in the admin website: lessons, notes, videos, vocabulary with generated Taiwanese Mandarin audio, quiz questions, preview as learner, hide ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e02-course-content-in-the-admin-website)).

## Outcome

An admin builds a full lesson and previews it as a learner.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | 1, 2, 3, 4 |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-07, BR-08, BR-09, BR-13, BR-14a. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Requirements

Settled with Thành section by section on 2026-12-22, from the [PRD](../../prd-shuoba-v1/prd-shuoba-v1.md) (CAP-3, UJ-3), the client BRD (QT-01 to QT-05, QT-11), the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md) (AD-7, AD-8, AD-9, AD-10, AD-17) and [EXPERIENCE.md](../../ux-system-shuoba-v1/EXPERIENCE.md).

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

**Video**
- **E02-REQ-25 — Add video:** WHEN a teacher picks a type (lecture or situation), a title and a file, the admin website shall upload the video to that lesson.
- **E02-REQ-26 — Upload progress:** WHILE a video uploads, the admin website shall show the percentage done.
- **E02-REQ-27 — Resume upload:** IF the network drops during an upload, THEN the admin website shall continue from the last saved part once it returns.
- **E02-REQ-28 — Leave warning:** IF a teacher closes or leaves the page during an upload, THEN the admin website shall ask for confirmation.
- **E02-REQ-29 — Wrong file:** IF a file is not MP4 or exceeds the plan's size limit, THEN the system shall refuse it, naming the reason and the fix (BR-08).
- **E02-REQ-30 — Wrong compression:** IF an MP4 file's video is not H.264, THEN the admin website shall refuse it and point to the HandBrake guide.
- **E02-REQ-31 — HandBrake guide:** The admin website shall link a Vietnamese HandBrake guide with a ready preset beside the upload button.
- **E02-REQ-32 — Edit video:** WHEN a teacher saves a video's title, type or order, the system shall apply the change at once.
- **E02-REQ-33 — Replace file:** WHEN a replacement file finishes uploading, the system shall swap it in, keep title and position, and delete the old file.
- **E02-REQ-34 — Failed replacement:** IF a replacement upload fails or is cancelled, THEN the system shall keep the old file.
- **E02-REQ-35 — Delete video:** WHEN a teacher confirms deleting a video, the system shall delete its record and file for good.
- **E02-REQ-36 — Private video:** The system shall store every video privately and open it only through a signed link that expires after 3 hours (BR-07).
- **E02-REQ-37 — Publish waits for upload:** WHILE a lesson has a video upload in progress, the system shall refuse to publish that lesson.
- **E02-REQ-64 — Continue after closing:** WHILE an interrupted upload is less than 24 hours old, the lesson page shall offer "Tải tiếp" and "Huỷ".

**Vocabulary**
- **E02-REQ-38 — Paste words:** WHEN a teacher pastes lines of `Hán tự | pinyin | nghĩa` or cells copied from Excel, the admin website shall split them into words.
- **E02-REQ-39 — Check before saving:** WHEN the admin website has split pasted words, it shall show an editable table before saving.
- **E02-REQ-40 — Red rows:** IF a row lacks a part or has no Chinese character in Hán tự, THEN the admin website shall mark it red and block saving.
- **E02-REQ-41 — Yellow rows:** IF a row repeats a word, lacks tone marks or has unequal syllable and character counts, THEN the admin website shall mark it yellow.
- **E02-REQ-42 — Traditional character reminder:** IF a word contains a Traditional-only character, THEN the admin website shall mark it yellow and still allow saving.
- **E02-REQ-43 — Add or replace:** WHEN a teacher saves pasted words, the admin website shall offer "Thêm vào cuối" or "Thay toàn bộ".
- **E02-REQ-44 — Confirm replace:** IF a teacher picks "Thay toàn bộ" on a lesson with words, THEN the admin website shall ask for confirmation.
- **E02-REQ-45 — Edit one word:** WHEN a teacher edits, deletes or moves one word, the system shall leave every other word unchanged.

**Audio**
- **E02-REQ-46 — Generate audio:** WHEN a teacher saves a new word or changes its characters, the system shall create one audio file with the configured Google Taiwan voice.
- **E02-REQ-47 — Keep audio:** WHEN a save leaves a word's characters unchanged, the system shall keep its audio file.
- **E02-REQ-48 — Failed audio:** IF audio creation fails, THEN the admin website shall show the failure on that word with a "Tạo lại" button.
- **E02-REQ-49 — Publish without audio:** IF a lesson has words without audio, THEN the admin website shall remind the teacher and still allow publishing.
- **E02-REQ-50 — Listen:** WHEN a teacher taps a word's audio button, the admin website shall play its audio file.
- **E02-REQ-51 — Own recording:** WHEN a teacher uploads a recording for a word, the system shall use it instead of the generated audio.
- **E02-REQ-52 — Voice check:** WHEN the voice is first set up, a teacher shall confirm it reads a sample list of Simplified words correctly.
- **E02-REQ-65 — Monthly audio limit:** IF a request would pass the configured monthly character limit, THEN the system shall keep the words, leave their audio pending and say why.

**Questions**
- **E02-REQ-53 — Write question:** WHEN a teacher saves a question with text, 2–4 answers and one correct answer, the system shall add it to the lesson.
- **E02-REQ-54 — Invalid question:** IF a question has empty or equal answers, or no correct answer, THEN the admin website shall refuse it with a field error.
- **E02-REQ-55 — Manage questions:** WHEN a teacher edits, moves or confirms deleting a question, the system shall apply the change at once.
- **E02-REQ-56 — Answers stay hidden:** The system shall store correct answers apart from questions and refuse every learner request for them (BR-09).
- **E02-REQ-57 — Few questions reminder:** IF a teacher publishes a lesson with 1–4 questions, THEN the admin website shall say learners must answer all correctly to pass, then allow it.
- **E02-REQ-58 — No quiz reminder:** IF a teacher publishes a lesson without questions, THEN the admin website shall say learners only tap "Đã học xong", then allow it.
- **E02-REQ-59 — Remove last question:** IF a teacher deletes the last question of a published lesson, THEN the admin website shall confirm the lesson becomes one without a quiz.

**Access and records**
- **E02-REQ-60 — Center separation:** The system shall let teachers read and change content of their own center only (AD-17).
- **E02-REQ-61 — Audit log:** WHEN a teacher publishes, hides, shows or deletes a lesson, or hides or shows a course, the system shall log the teacher and action.
- **E02-REQ-62 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark QT-01 to QT-05 and QT-11 as passed or failed.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | A teacher writes a course with lessons and notes and previews it | E02-REQ-01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 60, 61, 63 | BR-06, BR-13, BR-14a | OKR-1 |
| **2** | A teacher uploads lesson videos that play on every phone | E02-REQ-25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 64 | BR-07, BR-08 | OKR-1 |
| **3** | A teacher adds vocabulary that reads itself aloud | E02-REQ-38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 65 | BR-13 | OKR-1 |
| **4** | A teacher writes the quiz and finishes a full lesson | E02-REQ-53, 54, 55, 56, 57, 58, 59, 62 | BR-09 | OKR-1 |

## Done when

- An admin builds a full lesson with notes, two videos, vocabulary with Taiwanese Mandarin audio and quiz questions, then previews it.
- The admin website rejects a non-MP4 or oversize video and says why (BR-08).

## Boundaries

- Non-goal: the learner app lesson screens, watermark and unlock order (epic-learning-in-the-app). The lesson view built here for the preview is reused there.
- Non-goal: quiz submission, grading, completion and progress (epic-quizzes-progress-monitoring).
- Non-goal: images or audio in questions, tables or text colors in notes, two versions of a published lesson.
- Touch point: Google Cloud Text-to-Speech; owner: epic-course-content.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Decision: 2026-12-22 — Pinyin only, no zhuyin (Thành; closes PRD OQ-2).
- Decision: 2026-12-22 — No epic PRD: Thành settled the open product questions in this refinement.
- Decision: 2026-12-22 — Lessons get a Draft state; courses do not. Learners see a lesson only after "Đăng bài" (Thành; changes the PRD).
- Decision: 2026-12-22 — The preview is built in this epic as a shared lesson view in a phone frame; epic-learning-in-the-app reuses it (Thành).
- Decision: 2026-12-22 — Hiding a course stops new Lớp only (Thành).
- Decision: 2026-12-22 — For epic-learning-in-the-app and epic-quizzes-progress-monitoring: hidden and draft lessons are not counted in progress and do not block the next lesson; hiding or reordering never loses completions; editing or deleting questions never changes past scores or passes (Thành).
- Decision: 2026-12-22 — Chinese text is Simplified (Dũng, reported by Thành); audio uses Google's Mandarin (Taiwan) voice (Thành).
- Decision: 2026-12-22 — Lesson notes: bold, small headings, lists, images (Thành; closes PRD OQ-5).
- Decision: 2026-12-22 — Four stories in one lane, in table order, because all of them edit the same lesson page; story 4 closes the epic (Thành).
- Decision: 2026-12-22 — An `arch-epic` with Winston in a separate thread comes before the build (Thành). Final since 2026-12-22: [E02 technical design](arch-epic-course-content/arch-epic-course-content.md); the stories are no longer blocked.
- Note: 2026-12-22 — Thành reported that the E01 admin screens differ from the approved mockups. The shared admin shell (sidebar, table, status pills, search strip) must match the mockups before story 1 builds on it.
- Decision: 2026-12-22 — No separate screen design step for A01–A03. The new screens follow the approved design system (DESIGN.md, EXPERIENCE.md, admin mockups), and the builder compares screenshots with it before the pull request (Thành).
- Decision: 2026-12-22 — Teachers test with sample videos on the free Supabase plan; the Pro project opens when the four stories are done, before real lessons are entered (Thành).
- Decision: 2026-12-22 — Audio creation stops at 200,000 characters a month by our own limit, so a fault cannot create a Google bill (Thành).
