# E02 acceptance checklist: course content in the admin website

Marks each function of the client BRD (`docs/client-input/shuoba-brd-v1.md`, section 4) that epic E02 delivers as **Passed** or **Failed** (E02-REQ-62, OKR-1).

- **Automated:** the Vitest and pgTAP tests of the repository.
- **Walk-through:** 2026-12-23, a scripted browser (Chromium) on the real admin website code against a full local Supabase (database, login, storage). Google was replaced by a fixed MP3.
- **Live:** a person on the deployed development site. Thành used the lesson screens on 2026-12-23 and called them "tương đối ok", without a result per item. No row therefore claims a live pass.

Last updated: 2026-12-23. Verdict and findings: [E02 retrospective](../_bmad-output/initiative-shuoba-v1/tickets/epic-course-content/epic-course-content-retrospective.md).

| BRD | Function | Result | Evidence | Still to check by a person |
|-----|----------|--------|----------|----------------------------|
| QT-01 | Create, edit, order, hide courses | Passed | Walk-through (create, hide); automated (edit, order, show); pgTAP `10` | None |
| QT-02 | Create, edit, order, publish, hide lessons; delete drafts; counts | Passed | Walk-through; pgTAP `10` | None |
| QT-03 | Upload video with type, title, percentage; preview, edit, replace, delete | Passed | Walk-through: a 27 MB file continued after a network loss and after a closed tab, was replaced and played in the preview; HEVC, MOV and oversize files refused. Automated (edit, delete); pgTAP `11` | Play one uploaded video on a low-cost Android phone and on an iPhone |
| QT-04 | Paste vocabulary; audio per word | Passed for the list and the audio files; **voice quality not confirmed** | Walk-through: 25 words from Excel-style cells, red and yellow rows, own recording, failed word with "Tạo lại"; pgTAP `12` | Dũng's listening test (E02-REQ-52), in progress |
| QT-05 | Write questions with 2–4 answers and one correct | Passed | Walk-through (5 questions, field errors); automated (edit, order, delete); pgTAP `13`; a learner account gets no correct answer | None |
| QT-11 | View as a learner | Passed | Walk-through: video, words with audio, questions, notes with a picture | None |

## Differences from the BRD, decided earlier

- QT-01, QT-02: a course, and a lesson that was ever published, is hidden and never deleted (BR-13).
- QT-04: saving offers "Thêm vào cuối" or "Thay toàn bộ"; the BRD always replaced the list.
- Chinese text is Simplified with pinyin, read by a Mandarin (Taiwan) voice.
