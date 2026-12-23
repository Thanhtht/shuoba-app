---
type: epic
title: "Learning in the app"
parent: initiative-shuoba-v1
covers: [CAP-4, CAP-5, CAP-6, CAP-7]
okrs: [OKR-1, OKR-2, OKR-3]
invariants: [BR-06, INV-4, BR-07, INV-2, BR-11, BR-12, BR-14, BR-14a, INV-1, INV-3]
sources:
  - _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
companions:
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
after: []
refined: true
risk: high
---

# Learning in the app

## Description

Learners open their courses, follow lessons in order, watch watermarked videos, read lesson notes, study word cards with audio, mark lessons without a quiz as done and review flip cards ([PRD Epic map](../../prd-shuoba-v1/prd-shuoba-v1.md#e03-learning-in-the-app)).

## Outcome

A learner watches a watermarked video and hears a word on a low-cost Android phone.

## OKRs

| ID | Measure | Baseline | Passable | Good | Excellent | How Measured | Owning Stories |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OKR-1 | BRD required functions passing acceptance in the client review | 0 / 19 | 19 / 19 with listed minor issues | 19 / 19, no issues | 19 / 19 plus all should-have functions | Acceptance checklist at handover | 3 |
| OKR-2 | Learners who log in and finish their first video within 7 days of getting an account | n/a | 60% | 80% | 95% | Analytics funnel, weekly | 2 |
| OKR-3 | Active learners who study at least once in a week | n/a | 40% | 60% | 80% | Analytics, weekly average over month 1–2 | 1, 3 |

## Invariants

Inherited from the [initiative Invariants](../../initiative-shuoba-v1.md#invariants): BR-06, INV-4, BR-07, INV-2, BR-11, BR-12, BR-14, BR-14a, INV-1, INV-3. Architecture decisions in the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md#invariants-and-decisions) also bind this epic.

## Requirements

Settled with Thành section by section on 2026-12-23 and 2026-12-24, from the [PRD](../../prd-shuoba-v1/prd-shuoba-v1.md) (CAP-4 to CAP-7, UJ-1, UJ-2), the client BRD (HV-04 to HV-08, HV-10), the [arch spine](../../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md) (AD-5, AD-6, AD-7, AD-9, AD-13) and [EXPERIENCE.md](../../ux-system-shuoba-v1/EXPERIENCE.md).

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

**Protected video**
- **E03-REQ-34 — Play on tap:** The learner app shall start a video only WHEN the learner taps play.
- **E03-REQ-35 — Player controls:** The video player shall offer play, pause, seek, time and full screen.
- **E03-REQ-36 — Video parts:** The Video step shall list all videos of the lesson in the teacher's order, each with its type.
- **E03-REQ-37 — Next part:** WHEN a video ends and another part follows, the Video step shall suggest that part without playing it.
- **E03-REQ-38 — Resume:** WHEN a learner reopens an unfinished video on the same phone, the video player shall continue from the last position.
- **E03-REQ-39 — Fixed username:** WHILE a video is on screen, the video player shall show the learner's username in its bottom right corner (INV-2).
- **E03-REQ-40 — Moving username:** WHILE a video plays, the video player shall show the username a second time and move it about every 30 seconds (INV-2).
- **E03-REQ-41 — Full screen:** WHILE full screen is on, the video player shall keep both usernames visible and never use the phone's own video player.
- **E03-REQ-42 — iPhone full screen:** WHEN full screen starts on an iPhone, the video player shall fill the page and ask the learner to rotate the phone.
- **E03-REQ-43 — No way out:** The video player shall offer no download, picture-in-picture or casting.
- **E03-REQ-44 — Expired link:** IF a video link expires during viewing, THEN the learner app shall request a new link and continue from the same position (BR-07).
- **E03-REQ-45 — Video fails:** IF a video cannot play, THEN the video player shall show "Không phát được video." with the button "Thử lại".
- **E03-REQ-46 — Store test builds:** WHEN this story ends, the Android and iOS Capacitor test builds with the video player shall succeed (AD-13).
- **E03-REQ-47 (OKR-2) — Video events:** WHEN a video starts, reaches its end or fails to start, the learner app shall track one event with the account id only.

**Word review**
- **E03-REQ-48 — Words to review:** The word review (S12) shall take words from the open lessons of the current course only.
- **E03-REQ-49 — One round:** WHEN a learner starts a round, the word review shall pick up to 20 of these words and shuffle them across lessons.
- **E03-REQ-50 — Card front:** WHEN a card appears, the word review shall show only the Chinese characters.
- **E03-REQ-51 — Card back:** WHEN a learner taps the card, the word review shall show pinyin, meaning and the audio button.
- **E03-REQ-52 — Hear in review:** WHEN a learner taps the audio button on a card, the word review shall play that word's audio file.
- **E03-REQ-53 — Remembered:** WHEN a learner taps "Đã nhớ", the word review shall take that word out of the round.
- **E03-REQ-54 — Not remembered:** WHEN a learner taps "Chưa nhớ", the word review shall bring that word back at the end of the round.
- **E03-REQ-55 — Round finished:** WHEN no word is left in the round, the word review shall show the end of the round with "Ôn lượt nữa".
- **E03-REQ-56 — Nothing to review:** IF the open lessons hold no word, THEN the word review shall say so and offer a button back to the course.
- **E03-REQ-57 — No effect on progress:** The word review shall save no result and never change completions or course progress.
- **E03-REQ-58 — Review from the course page:** WHEN a learner taps the card of a fully completed course, the learner app shall open the word review.
- **E03-REQ-59 (OKR-3) — Review events:** WHEN a learner finishes a review round, the learner app shall track one event with the account id only.

**Acceptance**
- **E03-REQ-60 (OKR-1) — Acceptance checklist:** WHEN this epic ends, the acceptance checklist shall mark HV-04 to HV-08 and the no-quiz part of HV-10 as passed or failed.

## Story Coverage Matrix

| Story | Chunky Vertical Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **1** | A learner walks through a course in order | E03-REQ-01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33 | BR-06, INV-4, INV-1, BR-11, BR-12, BR-14, BR-14a, INV-3 | OKR-3 |
| **2** | A learner watches protected videos | E03-REQ-34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47 | BR-07, INV-2, BR-06 | OKR-2 |
| **3** | A learner reviews words with flip cards | E03-REQ-48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60 | BR-14 | OKR-1, OKR-3 |

## Done when

- A learner finishes a lesson without a quiz, the next lesson opens, and the server refuses a locked lesson (BR-14).

- A learner watches a video with the username watermark visible in full screen on Android and iPhone (INV-2).
- A learner hears a word's zh-TW audio on a low-cost Android phone.
- Test Android and iOS Capacitor builds with the video player succeed (AD-13).

## Boundaries

- Non-goal: quiz taking, grading, completion by quiz, best scores, pass celebration, teacher monitoring and Excel export (epic-quizzes-progress-monitoring).
- Non-goal: sending events to PostHog and dashboards (epic-product-analytics); this epic only calls `track()`.
- Non-goal: spaced repetition, saved review results, playback speed.
- Non-goal: offline video download.

## References

- parent — _bmad-output/initiative-shuoba-v1/initiative-shuoba-v1.md, section Capabilities
- prd — _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md, section Epic map
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md, section Capability map
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md

## Notes

- Decision: 2026-12-23 — "Đã học xong", completion records, unlock order and course progress move here from epic-quizzes-progress-monitoring, so the path can be tested before quizzes exist (Thành).
- Decision: 2026-12-23 — "Đã học xong" needs one confirmation and no watched-video condition (Thành).
- Decision: 2026-12-24 — One fixed username and one that moves about every 30 seconds (Thành; changes the mockup).
- Decision: 2026-12-24 — Resume position and step ticks live on the phone only; completions live on the server (Thành).
- Decision: 2026-12-24 — Step order is Video, Từ vựng, Ghi chú, Kiểm tra; the preview built in the course content epic follows it too (Thành).
- Decision: 2026-12-24 — Word review has "Đã nhớ" and "Chưa nhớ", 20 words a round, nothing stored (Thành).
- Decision: 2026-12-24 — Three stories in one lane, in table order: story 1 builds the screens the others need, story 2 holds the highest risk, story 3 closes the epic (Thành).
- Decision: 2026-12-24 — An `arch-epic` with Winston in a separate thread comes before the build, because the quiz epic reuses the unlock rule (Thành).
- Decision: 2026-12-24 — Thành reviews all three stories once at the end, then one merge.
- Assumption: Real learners start after epic-quizzes-progress-monitoring; until then only Thành and Dũng test, because a lesson with questions cannot be completed before quizzes exist.
- Decision: 2026-12-24 — Moving a completed lesson later in the course opens every lesson before it, by the unlock rule; no warning to the teacher (Thành).
- Decision: 2026-12-24 — The [technical design](arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md) is written; the three stories can be built.
- Note: the last study date shown to teachers comes from the database (AD-11); epic-quizzes-progress-monitoring decides what counts as study.
