---
epic: epic-course-content
date: 2026-12-23
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospective: Course content in the admin website

## Epic summary

All four stories are merged and deployed. At review time their ticket records still said `backlog`, because nobody updated them after the merges; the review treated them as finished on the evidence of the merged pull requests.

| Story | Merged in |
|---|---|
| 2.1 Course, lessons, notes, preview | #43 |
| 2.2 Lesson videos | #45 |
| 2.3 Vocabulary with audio | #47 |
| 2.4 Questions | #47 |
| Changes after Thành's first look | #48 |

**Range:** `10b8c5d..0046fe1`. The unrelated commits #40 and #44 sit inside it.

**Trace:** every requirement E02-REQ-01 to 65 is covered by a story. The tool reports BR-14a as missing because its parser ignores the letter suffix.

**Evidence read:** epic file, technical design, story files, migrations 9 to 12, content functions, the lesson screens, CI runs.

**Evidence missing or narrowed**
- The stories have no plan files, so decisions were read from the pull requests.
- The hosted backend cannot be reached from the review environment. A full local Supabase stood in for it, with Google replaced by a fixed MP3.
- The code review was one inline pass. The voice check and video edit dialogs were not read in full.

## Findings

### Defects, fixed in the pull request that adds this document

| # | Finding | Requirement |
|---|---|---|
| F1 | **Notes looked lost after a change of tab.** After "Lưu ghi chú", opening another tab and coming back showed the old text. The next save then warned, wrongly, that another teacher had changed the notes. Unsaved text was dropped without a question, also when a link left the page. | E02-REQ-18, 63 |
| F2 | **Typing right after adding a picture removed the picture**, because the editor left the picture selected. | E02-REQ-18, 20 |
| F3 | **A word whose characters changed stayed at "Đang tạo âm thanh"** until the teacher opened the tab again. | E02-REQ-46 |
| F4 | **"Đăng bài" on the course page gave no reminder** of words without audio, a missing quiz or a short quiz. Only the lesson page did. | E02-REQ-49, 57, 58 |
| F5 | **Password login was off in a local Supabase built from the repository.** A setting meant to stop sign-up also switched off login. Hosted projects take this setting from the dashboard. Sign-up is still refused after the fix. | AD-15 |

### Open, not blocking

| # | Finding | Disposition |
|---|---|---|
| F6 | The browser's Back button still leaves unsaved notes without a question. | Accept for now |
| F7 | Cells of a table pasted from Word are joined without a space ("O1O2"). | Defer |
| F8 | A recording that was uploaded but never confirmed stays in storage. | Defer |
| F9 | E02-REQ-57 says the website shows the "all correct" rule while a lesson has 1–4 questions. Thành removed the notice from the tab (#48); the rule now shows only in the publish dialog. | Update the requirement text |
| F10 | The iOS test build was cancelled on the last four pushes to `main` (`b9530fb`, `c9ace99`, `2d0ff53`, `0046fe1`). The Android build passed on all four. Cause not established. | Look again before epic-learning-in-the-app ends |

### Aggregate views

- **Size:** `apps/admin/src/lib/api.ts` grew from 472 to 885 lines. The E01 review asked to split it when this epic added its calls; that was not done.
- **Duplication:** `functionError` is still copied in both apps' `api.ts`.
- **Seams between stories:** F1 and F3 passed each story's own tests. They appear only when a teacher does two things in one visit.

## Behavior verification

On 2026-12-23, with the fixes in place:
- Teacher walk-through in Chromium: 44 of 44 checks pass. Before the fixes, F1 to F4 were reproduced the same way.
- Learner account over the API: 15 of 15 checks pass. A published lesson opens in a hidden course; drafts, hidden lessons, correct answers, files without a link and expired links are refused.
- Unit and component tests: 452 pass, 6 of them new.
- Database tests: 306 pass.

**Not run:** the hosted site, real Google audio, playback on real phones, two teachers at once in two browsers (covered by automated tests only), the Playwright test of the repository.

## Previous-retro follow-through

| Item | Landed |
|---|---|
| A1, A2, A3, A5 | Yes, recorded in the E01 retrospective (#37, #38) |
| A4 End-to-end test with four secrets | No. The job was skipped again on `0046fe1` |
| A6 Netlify cleanup | Partly. Thành deleted the sites on 2026-12-23; both `netlify.toml` files remain |

## Action items

Status on 2026-12-23, after Thành approved this document:
- **Done:** A5.
- **Open:** A1, A2, A3, A4, A6. Story 2.3 is marked done while its listening test (E02-REQ-52) is open as A1.
- **Process lesson:** now a rule in `CLAUDE.md`.

| # | Action | Owner |
|---|---|---|
| A1 | Listening test of the voice (E02-REQ-52); pass the result on | Dũng, through Thành |
| A2 | Play one uploaded video on a low-cost Android phone and on an iPhone | Thành |
| A3 | Run the end-to-end test in CI against a local Supabase. It needs no secrets from Thành and replaces E01 item A4 | Claude, before epic-learning-in-the-app |
| A4 | Split `api.ts`, share `functionError`, delete `netlify.toml` | Claude, with the next admin change |
| A5 | Mark the four stories done and reword E02-REQ-57 | Claude, after Thành accepts |
| A6 | Create the Supabase Pro project before teachers enter real lessons (AD-34) | Thành decides the date; 25 USD a month |

**Process lesson:** an epic check must include one full visit by a teacher in a real browser, with changes made in several tabs. Tests of single screens did not show F1 to F4.

## Decision records

None proposed. The hard-to-reverse decisions are in the technical design (AD-26 to AD-34).

## Acceptance verdict

**Accepted with open items**, judged against the declared `Done when`:

| Criterion | Result | Evidence |
|---|---|---|
| An admin builds a full lesson with notes, two videos, vocabulary with Taiwanese Mandarin audio and quiz questions, then previews it | Met, except that nobody has confirmed the voice yet | Walk-through with stand-in audio; A1 is open |
| The website rejects a non-MP4 or oversize video and says why | Met | Walk-through; pgTAP `11` |

This is the review's verdict, given with F1 to F5 fixed. Thành approved this document on 2026-12-23, which is the human decision. If the listening test fails, the technical design names two fallbacks.
