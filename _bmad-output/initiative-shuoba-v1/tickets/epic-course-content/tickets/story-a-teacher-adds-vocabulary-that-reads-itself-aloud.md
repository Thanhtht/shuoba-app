---
id: 3
type: story
title: "A teacher adds vocabulary that reads itself aloud"
parent: epic-course-content
covers: [E02-REQ-38, E02-REQ-39, E02-REQ-40, E02-REQ-41, E02-REQ-42, E02-REQ-43, E02-REQ-44, E02-REQ-45, E02-REQ-46, E02-REQ-47, E02-REQ-48, E02-REQ-49, E02-REQ-50, E02-REQ-51, E02-REQ-52, E02-REQ-65]
okrs: [OKR-1]
invariants: [BR-13]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-vocab.png
after: [1]
refined: true
hitl: true
risk: medium
---

# A teacher adds vocabulary that reads itself aloud

## Description

A teacher pastes a word list, fixes marked rows, and each word gets audio in a Taiwanese Mandarin voice that the teacher can replace with an own recording. Thành opens the Google Cloud account with billing first.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-13` (no hard delete of learning data).
- Must not build here: flip-card review and learner app word cards (epic-learning-in-the-app).
- The Google key exists only in Edge Function secrets (AD-3); the repository is public.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E02-REQ-38 | 20 lines with `\|`; the same 20 rows copied from Excel | 20 words each time | Automated test |
| E02-REQ-40 | A row without meaning; a row whose Hán tự is "abc" | Both red with a reason; saving blocked | Negative test |
| E02-REQ-41 | 你好 with "nǐ"; "ni hao"; a repeated word | All yellow with a reason; saving allowed | Automated test |
| E02-REQ-42 | 請假 pasted | Yellow reminder; saving allowed | Automated test |
| E02-REQ-43 | Add 3 words to 20; then replace all with 5 | 23 words; then a confirmation and 5 words | Automated test |
| E02-REQ-47 | Change only the meaning of a word | Same audio file; no request to Google | Automated test |
| E02-REQ-48 | Google returns an error for one word | That word shows the failure and "Tạo lại"; others play | Negative test |
| E02-REQ-51 | Upload a recording, then edit the meaning | The recording still plays | Automated test |
| E02-REQ-52 | A sample list of Simplified words, some with several readings | A teacher signs off the list; wrong words are noted | Manual check |
| E02-REQ-65 | Set the limit to 5 characters, save 3 words | Words are kept, audio stays pending, the reason shows; no further request to Google | Negative test |

Verify: Thành pastes a real word list from Excel, listens to the words in the phone frame, replaces one with a recording and adds three more words.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-3, AD-8)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-31, AD-33)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #key-flows (Cô Hà prepares a course)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Admin-form.png, S1-vocab.png

## Notes

- Decision: 2026-12-22 — Google Cloud Text-to-Speech, Mandarin (Taiwan) voice, Simplified text (Thành; script confirmed by Dũng).
- Prerequisite: Thành opens a Google Cloud account with a billing card, and a budget alert at 5 USD a month is set (arch spine, Spend caps). Free limit: 4 million characters a month for Standard and WaveNet voices; above it Google charges.
- Assumption: the Taiwan voice reads Simplified text correctly. Run the voice check before building the word list. If it fails, convert the text to Traditional before the Google call and check again; if that fails too, stop and ask Thành (E02 design).
