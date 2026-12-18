---
id: 2
type: story
title: "A learner installs the app from a Zalo link"
parent: epic-sign-in-accounts-cohorts
covers: [E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04]
okrs: [OKR-2]
invariants: [INV-3]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-zalo.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-install.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-install-ios.png
after: [1]
refined: true
hitl: true
risk: medium
---

# A learner installs the app from a Zalo link

## Description

A learner who taps the teacher's Zalo link is guided out of Zalo's browser and installs ShuoBa on the home screen before logging in, so the first login happens inside the installed app. Thành tests on a real Android phone and a real iPhone; the story also proves the learner app wraps into Android and iOS test builds with Capacitor (AD-13).

## Requirements

- **E01-REQ-01 — Open in browser:** WHEN the learner app opens inside Zalo or another in-app browser, the learner app shall show S14.
- **E01-REQ-01 — Copy link fallback:** WHEN the learner taps "Sao chép link" on S14, the learner app shall copy the app address to the clipboard.
- **E01-REQ-01 — Stay anyway:** WHEN the learner taps "Bỏ qua, học luôn ở đây" on S14, the learner app shall continue to S01.
- **E01-REQ-02 — Install guide first:** WHEN the learner app opens in Chrome or Safari and is not installed, the learner app shall show S11 before S01.
- **E01-REQ-02 — Skip install:** WHEN the learner taps "Bỏ qua, dùng trên trình duyệt", the learner app shall show S01 and stop showing S11 automatically on that browser.
- **E01-REQ-03 — Android one button:** WHERE the browser offers an install prompt, S11 shall show one "Cài ứng dụng" button that opens that prompt.
- **E01-REQ-03 — Manual fallback:** WHERE the browser offers no install prompt, S11 shall show the manual steps behind "Nút không hoạt động? Xem cách cài thủ công".
- **E01-REQ-04 — iPhone steps:** WHERE the browser is Safari on iPhone, S11 shall show the three illustrated steps Chia sẻ → Thêm vào MH chính → Thêm.
- **E01-REQ-02 — Installed app:** WHEN the learner opens the installed app from the home screen, the learner app shall open S01 without S11.
- **Account — Guide again:** The S10 Account screen shall link to S11 (link placed now; S10 itself comes in story 3).
- **AD-13 — Device adapters:** The learner app shall reach install prompt, storage and full screen only through adapters in `apps/learner/src/platform/`.
- **AD-13 — Android test build:** WHEN CI builds the learner app with Capacitor for Android, the build shall produce an app that opens S01 in an emulator.
- **AD-13 — iOS test build:** WHEN CI builds the learner app with Capacitor for iOS, the build shall produce an app that opens S01 in a simulator.

## Invariants & Boundaries

- Binding invariants: `INV-3` (learners only in the learner app).
- Must not build here: login rules (story 1), store accounts, store listings or signing for release.
- The learner app keeps working in the browser when the learner skips installing.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-01 | Tap the link inside Zalo on Android and on iPhone | S14 with "Mở bằng trình duyệt" steps and "Sao chép link" | Thành, real phones |
| E01-REQ-03 | Open the link in Chrome on Android | S11 with one "Cài ứng dụng" button; tapping it shows Chrome's install dialog | Thành, real Android phone |
| E01-REQ-04 | Open the link in Safari on iPhone | S11 with the three illustrated steps | Thành, real iPhone |
| E01-REQ-02 | Open the installed app from the home screen | S01, no install guide | Thành, both phones |
| E01-REQ-02 | Tap "Bỏ qua, dùng trên trình duyệt", reload | S01; S11 does not show again | Browser test |
| AD-13 | CI Capacitor builds | Android and iOS builds succeed and open S01 | CI job logs |

Verify: Thành sends himself the preview link by Zalo, taps it on an Android phone and an iPhone, follows the screens, and ends with the ShuoBa icon on both home screens opening the login screen.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-1, AD-13), section Stack (vite-plugin-pwa, Capacitor)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#key-flows (Lan's first day, step 2), #information-architecture
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-zalo.png, S1-install.png, S1-install-ios.png

## Notes

- Decision: 2026-12-18 — "Test build" means the app compiles and opens in an Android emulator and an iOS simulator on CI; no Apple or Google developer account is needed until store work.
- Open question: The real web address in the Zalo link (UX-OQ-4) — owner Thành; preview addresses are enough for this story.
