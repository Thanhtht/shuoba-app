---
id: 3
type: story
title: "A learner reviews words with flip cards"
parent: epic-learning-in-the-app
covers: [E03-REQ-48, E03-REQ-49, E03-REQ-50, E03-REQ-51, E03-REQ-52, E03-REQ-53, E03-REQ-54, E03-REQ-55, E03-REQ-56, E03-REQ-57, E03-REQ-58, E03-REQ-59, E03-REQ-60]
okrs: [OKR-1, OKR-3]
invariants: [BR-14]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-vocab.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png
after: [1, 2]
refined: true
hitl: false
risk: low
---

# A learner reviews words with flip cards

## Description

A learner reviews shuffled word cards from the open lessons and repeats the words not yet remembered. This story closes the epic with a full walk-through as a real learner.

## Requirements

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

## Invariants & Boundaries

- Binding invariants: `BR-14`.
- Must not build here: spaced repetition or saved review results.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E03-REQ-48 | Words in lesson 1 (open) and lesson 5 (locked) | Only words of lesson 1 appear | Database or API test |
| E03-REQ-49 | 35 words available; 8 words available | 20 cards; 8 cards | Unit test |
| E03-REQ-51 | Tap a card | Pinyin, meaning and audio button appear | Component test |
| E03-REQ-54 | Mark 2 of 5 words "Chưa nhớ" | Both return at the end until marked "Đã nhớ" | Component test |
| E03-REQ-56 | Open lessons without words | Message and button back to the course | Component test |
| E03-REQ-57 | Finish a round | Progress and completions unchanged | Database test |
| E03-REQ-59 | Finish a round | One event, account id only | Unit test |
| E03-REQ-60 | Walk HV-04 to HV-08 and HV-10 (no quiz) | Checklist filled with evidence | Browser walk-through as a learner |

Verify: A learner reviews a round, marks two words "Chưa nhớ", sees both again at the end, and finds no word from a locked lesson.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/epic-learning-in-the-app.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-5, AD-6, AD-7, AD-9, AD-12, AD-13)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-learning-in-the-app/arch-epic-learning-in-the-app/arch-epic-learning-in-the-app.md (AD-35, AD-40)
- technical design — _bmad-output/initiative-shuoba-v1/tickets/epic-course-content/arch-epic-course-content/arch-epic-course-content.md (AD-26, AD-27, AD-31)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#information-architecture, #component-patterns, #state-patterns, #interaction-rules
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-vocab.png, _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/Main.png

## Notes

- Decision: 2026-12-24 — The app loads all words of the open lessons once and builds rounds on the phone; words not yet shown in this visit come first; identical words count once (Thành).
- Decision: 2026-12-24 — "Đã nhớ" and "Chưa nhớ" buttons; results are not stored; 20 words a round (Thành).
- Decision: 2026-12-24 — No mockup exists for S12; the builder uses the approved word card and tokens, and Thành sees the screen in the epic review.
- Note: should-have scope. This story can move later without blocking the others.
