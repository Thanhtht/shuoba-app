# E03 acceptance checklist: learning in the learner app

Marks each function of the client BRD (`docs/client-input/shuoba-brd-v1.md`, section 4) that epic E03 delivers as **Passed**, **Failed** or **Not run** (E03-REQ-60, OKR-1). Quiz, grading, the best score and teacher monitoring belong to epic E04.

- **Automated:** the Vitest and pgTAP tests of the repository. pgTAP ran on the full local Supabase (`supabase test db`): 15 files, 354 tests, all passed.
- **Walk-through:** 2026-12-24, a scripted mobile-size browser (Chromium) on the real learner app code against a full local Supabase (database, storage with signed links). Two browser tabs were used in one visit, and a teacher's changes were made in the database between steps (a lesson hidden, a question removed). The session was set directly, so the login screen and the `auth-login` Edge Function were **not** part of this walk.
- **Live:** a person on the deployed development site. Not yet done: the E03 database changes (migrations 13 and 14) are not on the development project until `deploy-dev.yml` runs.

| BRD | Function | Result | Evidence | Still to check by a person |
|-----|----------|--------|----------|----------------------------|
| HV-04 | My courses, with the "Đã học x/y bài" bar | Passed | Walk-through: bar 0/4 to 4/4; pgTAP `14` (progress counts published lessons only) | None |
| HV-05 | Lesson list in order; done lessons ticked; locked lessons show a hint (EXPERIENCE.md replaces "cannot be tapped") | Passed, **without the best quiz score** (epic E04) | Walk-through: only lesson 1 open at the start, hint on a locked lesson, a tab not refreshed kept showing the old lock and opened nothing, a reload opened lesson 2; pgTAP `14` (BR-14, BR-14a) | None |
| HV-06 | Lecture video: plays in the app, seek, full screen, no download button | Passed in Chromium with a VP9 MP4 file from a real signed link; **H.264 not run** | Walk-through: the video moved on after "Phát", username shown over it; Vitest on the player | A real H.264 file on an iPhone and on a low-cost Android phone (TQ-1, TQ-2) |
| HV-07 | Situation video as its own part | Passed (same player) | Vitest `learner-video` | As HV-06 |
| HV-08 | Vocabulary: characters, pinyin, meaning; tap plays the audio | Passed | Walk-through: audio file fetched through a signed link (200 and 206), word without audio shows with the button off | Audio on a real phone |
| HV-10 | Mark as learned, lessons **without** a quiz | Passed | Walk-through: confirmation, one completion in the database, next lesson opens; lesson with a question shows "Phần kiểm tra sẽ có trong bản sau" and no button; pgTAP `14` | The quiz part is epic E04 |
| (new) S12 | Flip-card word review | Passed | Walk-through: only words of open lessons, none from locked, hidden or draft lessons; a repeated word counted once; "Chưa nhớ" returns the word; "Ôn lượt nữa"; the finished-course card and the tab both open it; no completion changed; pgTAP `15`; Vitest `review.test.tsx` | Thành's look at the screen (no mockup exists) |

## Not run

- Real iPhone and cheap Android phone (full-screen turn, seek while turned).
- A real H.264 video file.
- The Playwright end-to-end spec in `apps/learner/e2e` (needs the E2E variables in CI).
- Login through `auth-login` in this walk, and `deploy-dev.yml` for migrations 13 and 14.
- The Capacitor Android and iOS test builds for this story.

## Findings of the walk

- A tab left open on the course page keeps showing the old lock state until it is refreshed or comes back into focus. The server still decides what opens, so nothing unsafe opens. This is as designed (AD-37); noted so nobody reports it as a bug.
- When a teacher hides a lesson, the next published lesson becomes open at once (hidden lessons neither count nor block, E03-REQ-17), so its words join the review.
