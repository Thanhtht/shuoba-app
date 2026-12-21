---
title: 'A learner installs the app from a Zalo link'
type: feature
ticket: 'story-a-learner-installs-the-app-from-a-zalo-link'
created: '2026-12-21'
status: done
baseline_revision: '55e75ebff2776db9508b1a37b957b6953ed75b7b'
route: full
route_source: auto
risk: medium
review: quick
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-zalo.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-install.png
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-install-ios.png
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-01, E01-REQ-02, E01-REQ-03, E01-REQ-04, OKR-2, INV-3

**Problem:** A learner who taps the teacher's Zalo link lands in Zalo's in-app browser, which cannot install apps, and logs in before installing. On iPhone the installed app keeps separate storage, so that first login is lost. The learner app also has no proof that it wraps into Android and iOS apps.

**Approach:** Add a gate in front of the learner routes that shows S14 (open in a real browser) inside in-app browsers and S11 (install guide) in Chrome or Safari before S01, behind adapters in `apps/learner/src/platform/`. Add Capacitor and a CI job that builds an Android and an iOS test build and opens S01 in an emulator and a simulator.

## Boundaries & Constraints

**Always:** INV-3 (learners only in the learner app). The learner app keeps working in the browser when the learner skips installing. All screen text comes from `apps/learner/src/i18n/vi.ts`. Device features (install prompt, storage, full screen) are reached only through `apps/learner/src/platform/`. Capacitor 9.2 as pinned in the arch-epic Stack table.

**Never:** login rules (story 1.1, already done); the S10 Account screen (story 1.3 — it adds the link to S11); store accounts, listings or signing; Apple or Google developer accounts; push, camera or other native plugins.

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-01 | Opened in Zalo | User agent contains Zalo, Facebook, Messenger, Instagram or Line | S14 with three steps, "Sao chép link", "Bỏ qua, học luôn ở đây" | No error expected |
| E01-REQ-01 | Copy link | Tap "Sao chép link" | App address on clipboard, button shows "Đã sao chép" | Clipboard refused: address shown in a selectable box |
| E01-REQ-01 | Stay anyway | Tap "Bỏ qua, học luôn ở đây" | S01, S11 not shown in this visit | No error expected |
| E01-REQ-02 | Phone browser, not installed | Chrome or Safari on a phone, no skip saved | S11 before S01 | No error expected |
| E01-REQ-02 | Skip install | Tap "Bỏ qua, dùng trên trình duyệt", reload | S01; S11 not shown again on this browser | No error expected |
| E01-REQ-02 | Installed or native app | Display mode standalone, iOS standalone, or Capacitor | S01, no S11 | No error expected |
| E01-REQ-03 | Android with install prompt | Browser fired `beforeinstallprompt` | One "Cài ứng dụng" button opens the browser's install dialog | Dialog dismissed: stay on S11 |
| E01-REQ-03 | Android without prompt | No prompt event | Manual steps shown (the S11 Android tab) | No error expected |
| E01-REQ-04 | Safari on iPhone | iPhone or iPad user agent | S11 on the iPhone tab with three steps: Chia sẻ → Thêm vào MH chính → Thêm | No error expected |
| INV-3 | Desktop browser | Not a phone or tablet | S01 straight away, no S11 | No error expected |

**Decisions (agent, from the story):** S11 shows automatically on phones and tablets only, so desktop test and admin-preview flows are not interrupted. The skip choice is kept in the browser's local storage; the S14 "stay anyway" choice lasts for that visit only. The native Android and iOS folders are generated in CI (`cap add`), not committed.

</frozen-after-approval>

## Code Map

- `apps/learner/src/App.tsx` -- routes; wrap them with the new gate. Do not change `RequireLearner`.
- `apps/learner/src/i18n/vi.ts` -- add `zalo` (S14) and `install` (S11) message groups; reuse `fill()`.
- `apps/learner/src/components/ui.tsx` -- reuse `primaryButtonClass`; tokens in `src/index.css`.
- `apps/learner/src/main.tsx` -- start the install-prompt listener before React renders (the event fires once, early).
- `apps/learner/src/test-utils.tsx` -- `renderApp()` mounts `App`; keep jsdom (desktop agent) landing on S01 so story-1 tests stay green.
- `apps/learner/vite.config.ts` -- PWA manifest already installable (`display: standalone`, icons); no change expected.
- `.github/workflows/ci.yml` -- add Capacitor jobs next to `unit`; reuse the pnpm and Node 22 setup steps.
- `docs/operations.md` -- add a short "Test builds and phone install" section.

## Tasks & Acceptance

**Execution:**
- [ ] `apps/learner/src/platform/{install,storage,fullscreen}.ts` -- environment detection (in-app browser, iOS, Android, phone, standalone, Capacitor), install prompt capture and trigger, local-storage flag, full-screen helper -- AD-13, E01-REQ-01..04
- [ ] `apps/learner/src/platform/platform.test.ts` -- Vitest for the detection table and the skip flag -- I/O Matrix
- [ ] `apps/learner/src/pages/OpenInBrowserPage.tsx`, `InstallGuidePage.tsx` -- S14 and S11 per the three mockups, Android and iPhone tabs, manual-steps link -- E01-REQ-01..04
- [ ] `apps/learner/src/components/InstallGate.tsx`, `App.tsx`, `main.tsx` -- gate order S14 → S11 → routes; `/install` route reachable any time -- E01-REQ-01, 02
- [ ] `apps/learner/src/i18n/vi.ts` -- all new text -- Always
- [ ] `apps/learner/src/install-gate.test.tsx` -- Vitest for each matrix row with a stubbed user agent -- I/O Matrix
- [ ] `apps/learner/capacitor.config.ts`, `apps/learner/package.json`, `pnpm-lock.yaml` -- Capacitor 9.2 packages and config (app id `vn.shuoba.learner`, web dir `dist`) -- AD-13
- [ ] `.github/workflows/ci.yml` -- jobs `capacitor-android` (Linux, emulator) and `capacitor-ios` (macOS, simulator): build web, `cap add`, `cap sync`, build debug app, install, launch, screenshot uploaded as artifact -- AD-13 test builds
- [ ] `docs/operations.md` -- how to read the build jobs and send the preview link to phones -- Verify path

**Acceptance Criteria:**
- AD-13: The learner app shall reach the install prompt, storage and full screen only through `apps/learner/src/platform/`.
- AD-13: WHEN CI builds the learner app with Capacitor for Android, the build shall produce an app that opens S01 in an emulator.
- AD-13: WHEN CI builds the learner app with Capacitor for iOS, the build shall produce an app that opens S01 in a simulator.
- E01-REQ-02: WHEN the learner opens the installed app from the home screen, the learner app shall open S01 without S11.
- Account — Guide again: The S11 screen shall be reachable at `/install` so story 1.3 can link to it from S10.

## Implementation Notes

- Built directly from the plan in one session (no coding subagent). Files: `apps/learner/src/platform/{install,storage,fullscreen,clipboard}.ts`, `components/{InstallGate,StepList}.tsx`, `pages/{OpenInBrowserPage,InstallGuidePage}.tsx`, `capacitor.config.ts`, `scripts/capacitor-{android,ios}-check.sh`, CI jobs `capacitor-android` and `capacitor-ios`, `docs/operations.md` section.
- Added a `clipboard.ts` adapter next to the three in the plan (same AD-13 rule).
- Capacitor CLI 9.2 needs Node 24, so the two CI jobs use Node 24; the other jobs stay on Node 22. `cap add android` and `cap add ios` were run locally under Node 24 and worked; the emulator and simulator steps could not be run in the cloud container.
- The app needs `VITE_SUPABASE_*` values to start, so the CI builds use placeholders.
- Known limit: an iPad that reports a Mac user agent is treated as desktop (goes straight to S01).

- 2026-12-21: Thành tested the Zalo link install flow on a real Android phone and a real iPhone; both OK. Story closed (PR #22).

## Plan Change Log

## Review Triage Log

- Self-review by the builder (no reviewer subagent): gate order, `/install` skip path, in-app "stay" path and the dismissed-prompt case traced against the code; no defects found beyond the iPad limit above (low, not fixed).

## Design Notes

- Gate order: `inApp && !stayedHere` → S14; else `phone && !standalone && !native && !skipped` → S11; else children. `/install` always renders S11 (its skip link goes to `/login`).
- Detection stays a pure function of `{ userAgent, standalone, native }` so tests pass fake values.
- Native check reads `window.Capacitor?.isNativePlatform?.()`; no Capacitor import in the web bundle.
- Keep the PWA service worker as is; Capacitor loads local files, the worker is harmless there.
- Android emulator proof: launch the activity, wait for the web view, check `uiautomator dump` text for "Đăng nhập", keep a screenshot. iOS: `simctl launch` and screenshot. These two jobs cannot be run in this cloud container (no emulator, no Mac); expect one or two CI fixes.

## Verification

**Commands:**
- `pnpm --filter learner test` -- expected: all Vitest tests pass
- `pnpm -r lint && pnpm --filter learner build` -- expected: no type errors; `dist/sw.js` and `dist/manifest.webmanifest` exist
- CI jobs `capacitor-android` and `capacitor-ios` -- expected: green, screenshot artifacts show the login screen

**Manual checks (if no CLI):**
- Thành sends the preview link to himself on Zalo, taps it on an Android phone and an iPhone, follows S14 and S11, and ends with the ShuoBa icon on both home screens opening the login screen.
