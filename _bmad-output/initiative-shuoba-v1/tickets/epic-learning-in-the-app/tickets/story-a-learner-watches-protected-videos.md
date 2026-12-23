---
id: 2
type: story
title: "A learner watches protected videos"
parent: epic-learning-in-the-app
covers: [E03-REQ-34, E03-REQ-35, E03-REQ-36, E03-REQ-37, E03-REQ-38, E03-REQ-39, E03-REQ-40, E03-REQ-41, E03-REQ-42, E03-REQ-43, E03-REQ-44, E03-REQ-45, E03-REQ-46, E03-REQ-47]
okrs: [OKR-2]
invariants: [BR-07, INV-2, BR-06]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-video.png
after: [1]
refined: true
hitl: true
risk: high
---

# A learner watches protected videos

## Description

A learner watches lesson videos inside the app with the own username always visible, also in full screen, and continues where the video stopped. Thành plays one video on a low-cost Android phone and on an iPhone.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-07`, `INV-2`, `BR-06`.
- Must not change: the teacher's preview still plays videos, without a learner's username.
- Must not build here: blocking screen recording; a web app cannot do it (AD-13).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-37 | Let part 1 of 2 end | Part 2 is suggested and does not play | Component test |
| E03-REQ-38 | Stop at 2:10, close the app, reopen the lesson | Continues from about 2:10 | Automated test and phone |
| E03-REQ-39 | Play a video | Username in the bottom right corner | Browser test and phone |
| E03-REQ-40 | Play for 2 minutes | The second username changes place about every 30 seconds and stays inside the picture | Component test and phone |
| E03-REQ-41 | Full screen on Android and iPhone | Both usernames visible, own controls shown | Phone check |
| E03-REQ-43 | Long-press the video, open the browser menus | The app offers no download, casting or picture-in-picture | Phone check |
| E03-REQ-44 | Use a link that has expired | Playback continues from the same position with a new link | Automated test |
| E03-REQ-45 | Cut the network while a video loads | "Không phát được video." and "Thử lại"; the retry works | Automated test |
| E03-REQ-46 | Run both Capacitor jobs on this code | Both finish with success, none cancelled | CI run |
| E03-REQ-47 | Start, finish and break a video | One event each, account id only | Unit test |

Verify: On a real Android phone and a real iPhone, a learner plays a video in full screen with both usernames visible, leaves, and continues from the same position.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-5, AD-6, AD-7, AD-9, AD-12, AD-13)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md (AD-38, AD-39, AD-40, AD-42)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-27, AD-31)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #interaction-rules
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-video.png

## Notes

- Decision: 2026-12-24 — In iPhone full screen, the app turns a landscape video by 90 degrees while the phone is upright (Thành). Fallback: only the rotate hint, IF the seek bar does not work on a real iPhone.
- Decision: 2026-12-24 — The player keeps its own controls, without a player library; no username means no playback.
- Decision: 2026-12-24 — One fixed username and one that moves about every 30 seconds; the mockup showed both fixed (Thành).
- Decision: 2026-12-24 — The resume position is kept on the phone only; a new phone starts videos from the beginning (Thành).
- Note: the iOS test build was cancelled on the last four pushes before 2026-12-23 (course content retrospective, F10). Those runs waited 15 minutes and no step started, so probably no macOS machine was free; the run after them passed. Start the job again IF this returns.
- High-risk extra check: Thành plays a video on a low-cost Android phone and an iPhone. This also closes action A2 of the course content retrospective.
