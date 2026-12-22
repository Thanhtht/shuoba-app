---
id: 2
type: story
title: "A teacher uploads lesson videos that play on every phone"
parent: epic-course-content
covers: [E02-REQ-25, E02-REQ-26, E02-REQ-27, E02-REQ-28, E02-REQ-29, E02-REQ-30, E02-REQ-31, E02-REQ-32, E02-REQ-33, E02-REQ-34, E02-REQ-35, E02-REQ-36, E02-REQ-37, E02-REQ-64]
okrs: [OKR-1]
invariants: [BR-07, BR-08]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-video.png
after: [1]
refined: true
hitl: false
risk: high
---

# A teacher uploads lesson videos that play on every phone

## Description

A teacher uploads, previews, replaces and deletes lecture and situation videos, and files that cheap phones cannot play are refused with a clear reason.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-07` (private video), `BR-08` (video types and size).
- Must not build here: username watermark and the learner app player (epic-learning-in-the-app).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-27 | Turn the network off at about 50%, then on | Upload continues from the saved part and finishes | Automated test and manual check |
| E02-REQ-28 | Close the tab during an upload | The browser asks for confirmation | Manual check |
| E02-REQ-29 | A MOV file; an MP4 above the size limit | Both refused with reason and fix; the server refuses them too | Negative test |
| E02-REQ-30 | An MP4 with HEVC video | Refused with a link to the HandBrake guide | Negative test |
| E02-REQ-33 | Replace a video, then cancel a second replacement | First swap keeps title and position; the cancelled one changes nothing | Automated test |
| E02-REQ-35 | Delete one of two videos | Record and stored file are gone | Database test |
| E02-REQ-36 | Open the file address without a link; open a link after 3 hours | Both refused | Database or API test |
| E02-REQ-37 | Publish during an upload | Refused with the reason | Negative test |
| E02-REQ-64 | Close the tab at 50%, reopen the lesson, pick the same file | Upload continues from the saved part; "Huỷ" removes it | Automated test and manual check |

Verify: Thành uploads a real lesson video, switches the wifi off and on during the upload, plays the video in the phone frame, and sees a video straight from an iPhone refused with a clear explanation.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-2, AD-7)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-27, AD-28, AD-31, AD-34)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #key-flows (Cô Hà prepares a course)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png, S1-video.png

## Notes

- Decision: 2026-12-22 — The limit is 50 MB on the free plan and 200 MB on Pro. At the chosen compression that is roughly 6 and 24 minutes (estimate).
- Decision: 2026-12-22 — Deleting a video is final. Teachers keep the originals in Google Drive (arch spine, Extra backups).
- High-risk extra check: play one uploaded file on a real low-cost Android phone and an iPhone.
