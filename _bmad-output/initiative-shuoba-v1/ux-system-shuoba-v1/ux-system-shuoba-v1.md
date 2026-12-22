---
title: "ShuoBa v1 — System UX Design"
template: ux-system
label: "System UX Design"
version: 1.0.0
status: final
created: "2026-12-17"
updated: "2026-12-18"
companions: [DESIGN.md, EXPERIENCE.md]
view: offer
sources:
  - docs/client-input/shuoba-brd-v1.md
  - docs/client-input/shuoba-logo.png
  - _bmad-output/initiative-shuoba-v1/prd-shuoba-v1/prd-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
---


# ShuoBa v1 — System UX Design

## Table of Contents
- [Design brief and foundation](#design-brief-and-foundation)
- [Visual identity and tokens](#visual-identity-and-tokens)
- [Information architecture](#information-architecture)
- [Component and state patterns](#component-and-state-patterns)
- [Interaction and accessibility](#interaction-and-accessibility)
- [Key system flows](#key-system-flows)
- [Artifacts and handoffs](#artifacts-and-handoffs)
- [Open questions](#open-questions)

## Design brief and foundation
Contracts: [DESIGN.md](DESIGN.md) (visual tokens) and [EXPERIENCE.md](EXPERIENCE.md) (navigation, behavior, states, flows). These two files win over any mockup or import.

Sources: [PRD](../prd-shuoba-v1/prd-shuoba-v1.md), [architecture spine](../arch-spine-shuoba-v1/arch-spine-shuoba-v1.md), [client BRD](../../../docs/client-input/shuoba-brd-v1.md), [logo](../../../docs/client-input/shuoba-logo.png). No trigger map or brand kit exists; this system creates the first brand layer, built on the logo (deep red, yellow, white).

| Surface | Form factor | Users | Design posture |
|---|---|---|---|
| **Learner app** (`apps/learner`) | PWA on phones, portrait 360–430 px; later wrapped for app stores (AD-13) | Learners: factory workers of many ages, often on low-cost Android phones | Follows the **style** of the Figma community UI kit "Speaker — Language Learning App, Mobile UI Kit" ([Thành's copy in Figma](https://www.figma.com/design/t0ehmDOgOKdM1hH8qJmEd4/Speaker-%E2%80%94-Language-Learning-App-%7C-Mobile-UI-Kit--Community-?node-id=3-6); references: [course path](imports/speaker-book-screen.png), [vocabulary](imports/speaker-vocabulary-screen.png), [lesson video](imports/speaker-lesson-video.png), [lesson question](imports/speaker-lesson-question.png), [type scale](imports/speaker-typography.png)). Feel: **friendly**. Colors from the ShuoBa logo, deep red used sparingly (Thành, 2026-12-17/18) |
| **Admin website** (`apps/admin`) | Web app on computers | Teachers (admin), center owner (super_admin) | Follows the **style** of the Figma community file "Web administrativa (CMS) 2024" by Hector Corona, CC BY 4.0 ([Thành's copy in Figma](https://www.figma.com/design/KPrgbcHIw6OzZN3ocFXu1t/Web-administrativa---CMS--2024--Community-?node-id=0-1); references: [list page](imports/figma-cms-list-page.png), [empty state](imports/figma-cms-empty-state.png), [form modal](imports/figma-cms-form-modal.png), [cover](imports/admin-reference-rium-cms-2024.png)). **Colors come from the ShuoBa logo, not from the template, and deep red is used sparingly** (Thành, 2026-12-18) |

**Admin style taken from the Figma template** (read from the file on 2026-12-18): white left sidebar with a soft right shadow; brand name, then the signed-in person (avatar, name, role); navigation groups with an outline icon, and sub-items marked by small colored ring dots; light grey canvas; large page title; a full-width white search strip under the title; one solid primary button with a soft colored shadow, and a quiet text filter ("Filter: All") on the right; data table on a white card with light grey header text, thin dividers and no outer border; status pills; an edit icon per row; a centered empty-state message with a primary button; forms in a modal with section headings in two columns; Poppins-like geometric type.

**Learner app style taken from the Speaker kit** (read from the file on 2026-12-18): clean white iOS-like screens; one strong primary color for buttons, progress bars and the video control bar; light tinted cards to highlight the current item; light grey (`#F8F8F8`) cards for the rest; a vertical lesson path of round markers joined by a line, with locked lessons greyed; inside a lesson, a close button and a thin progress bar on top and one full-width primary button ("Continue") at the bottom; video player with a solid control bar in the primary color; answer choices as tinted chips; bottom tab bar with a soft pill behind the active icon; SF Pro type scale (Headline 40/32/24/20, Title 24/20/18/16, Body 20/16/14).

**Deliberate changes from the Speaker kit:** the kit's blue is replaced by ShuoBa colors; tab bar items keep text labels under the icons for learners who read icons poorly; premium banners, chat, flags and streak counters are not used; Be Vietnam Pro replaces SF Pro so iPhone and Android look the same; lesson parts (lecture, situation, vocabulary, notes, quiz) are shown as step chips under the title.

**Deliberate changes from the admin template:**
- Template navy and accent blue are replaced by ShuoBa colors. Deep red appears only on the primary button, the active navigation item, links and the modal's thin top line (Thành: not too much deep red).
- Poppins has no Vietnamese character set, so the admin website uses **Be Vietnam Pro**, a geometric face of the same family look that is designed for Vietnamese.
- Form fields are boxed instead of underline-only, so empty fields are easy to see; the modal header is white with a thin red top line instead of a solid navy band.
- Status pills use soft tinted backgrounds with dark text, and table header text is darkened, so every label passes contrast.

Settled foundations (Thành, 2026-12-17):
- **Light mode only** in v1. Dark mode is deferred.
- **Legibility floor, no formal standard:** the BRD rules (text at least 16 px, touch targets at least 44 px, at most 3 taps from home to a video) plus large, clear Chinese characters and text contrast high enough to read outdoors. No formal WCAG conformance target.
- **Styled mockups first:** visual options are shown as colored HTML mockups, not grey wireframes.
- **Client wireframe not used:** the wireframe linked in the BRD is not available and is not an input. Screen ids S01–S11 and A01–A07 from the BRD stay as names.
- **Vietnamese UI only,** with all screen text in one message file so later languages need no redesign (arch-spine consistency conventions).
- **External tools:** no Figma work planned; mockups are self-contained HTML files.

## Visual identity and tokens
Tokens live in [DESIGN.md](DESIGN.md). Settled with Thành on 2026-12-18 after comparing colored mockups ([design canvas](https://claude.ai/artifact/DCGsKhUYmHLzPQ5TA346Zt)):

- **Learner app color option 1, "red as primary"** (Thành chose it over "yellow as primary"): brand red `#C8161D` for primary buttons, progress, the current lesson and active tab; warm yellow tint `#FFF4C7` for "you are here" highlights so red stays small; white and light grey surfaces from the Speaker kit.
- **Admin website:** template neutrals and layout, brand red only on the primary button, active menu item, links and the modal top line.
- **Type:** Be Vietnam Pro for both surfaces (Vietnamese diacritics), Noto Sans SC for Simplified Chinese (2026-12-22; was Traditional); learner body text at least 16 px, Chinese on word cards at least 38 px.
- **Shapes:** learner app 12/16 px corners, admin 4/6/8 px corners from the template.
- **Right and wrong answers:** green and red tints always carry ✓ Đúng or ✗ Sai, because error red sits close to brand red.
- Every text color pair in DESIGN.md was measured at 4.5:1 or more, except disabled grey, which marks locked items only.
- Light mode only.

## Information architecture
Full map in [EXPERIENCE.md#information-architecture](EXPERIENCE.md#information-architecture). Settled with Thành on 2026-12-18:

- **Learner app:** three tabs (Khoá học, Ôn từ vựng, Tài khoản). Home opens straight on the current course's lesson path; the separate course list becomes a **course switcher sheet** opened from the course name, which lists every enrollment with progress and expiry, and the app remembers the last course (Thành asked how multi-course learners switch; this answer was accepted). Lesson parts (lecture, situation, vocabulary, notes, quiz) are step chips on one lesson screen, freely tappable, with "Tiếp tục" to move on. Two taps from home to a video.
- **Admin website:** sidebar groups Học viên (Lớp, Danh sách học viên), Nội dung (Khoá học), Tổng quan (Phân tích), Hệ thống (Tài khoản quản trị, super_admin only). Every admin lands on **Lớp** after login (Thành). Forms open as modals, one level deep plus a confirmation.
- New screen ids continue the BRD numbering: S12 word review, S13 lesson notes, A08 cohort list, A09 cohort overview, A10 analytics, A11 admin accounts.

## Component and state patterns
Component anatomy and tokens: [DESIGN.md#components](DESIGN.md#components). Behavior: [EXPERIENCE.md#component-patterns](EXPERIENCE.md#component-patterns) and [EXPERIENCE.md#state-patterns](EXPERIENCE.md#state-patterns). Thành's decisions on 2026-12-18:

- **Locked lessons can be tapped** and show "Học xong Bài {n} để mở bài này" (changes the BRD's "cannot be tapped"; the server still blocks the content).
- **Access-ending warning** 7 days before the access end date, on the learner's course path (closes PRD OQ-6).
- **Pass celebration** after a quiz score of 80% or more: text "Chúc mừng bạn đã vượt qua bài kiểm tra! Bài học tiếp theo đã sẵn sàng", a short confetti effect, no sound.

Loading, empty, offline, error, session-ended, expired, audio-pending and permission states follow the table in EXPERIENCE.md, proposed by Sally and shown to Thành without objection.

## Interaction and accessibility
Rules: [EXPERIENCE.md#interaction-rules](EXPERIENCE.md#interaction-rules), [EXPERIENCE.md#voice-and-microcopy](EXPERIENCE.md#voice-and-microcopy), [EXPERIENCE.md#accessibility-floor](EXPERIENCE.md#accessibility-floor). Thành's decisions on 2026-12-18:

- The learner app calls the learner **"bạn"**, in short, warm, non-technical Vietnamese.
- **Quiz:** one question per screen, a **"Trả lời sau"** button to skip ahead, a return to unanswered questions after the last one, then a review list and "Nộp bài".
- The admin website calls a learner group **"Lớp"** for now.

Proposed by Sally and kept: no autoplay sound, no gesture-only actions, resume where the learner stopped, 44 px touch targets, confirmation before lasting admin actions, color never the only signal, reduced motion respected. No formal WCAG target.

## Key system flows
Flows: [EXPERIENCE.md#key-flows](EXPERIENCE.md#key-flows), covering PRD UJ-1 to UJ-6 plus the forgotten-password path. Thành's decisions on 2026-12-18:

- The first time a learner opens the Zalo link in a phone browser, the **install guide shows before login**, with a "Bỏ qua, dùng trên trình duyệt" option.
- **Quiz retakes are unlimited**, with no waiting time.
- **Install:** Android installs with one button (the phone's own install dialog); iPhone keeps manual steps because Safari offers no install prompt; a link opened inside Zalo first asks the learner to open it in Chrome or Safari (S14).

## Artifacts and handoffs
**Rule:** [DESIGN.md](DESIGN.md) and [EXPERIENCE.md](EXPERIENCE.md) are the contract. Where a mockup disagrees with them, the two files win.

- **Design canvas (live, private to Thành):** [ShuoBa – mẫu giao diện](https://claude.ai/artifact/DCGsKhUYmHLzPQ5TA346Zt). Fourteen settled screens; the rejected directions (A/B/C, navy admin, yellow-primary option 2) were removed.
- **Mockups in the repo:** [mockups/](mockups/) holds a PNG of each canvas artboard plus its `.dc.html` source.

| Screen | Mockup | Contract |
|---|---|---|
| S14 Open in browser (link opened inside Zalo) | [S1-zalo.png](mockups/S1-zalo.png) | [Key flows](EXPERIENCE.md#key-flows) |
| S11 Install guide, Android (one button) | [S1-install.png](mockups/S1-install.png) | [Key flows](EXPERIENCE.md#key-flows) |
| S11 Install guide, iPhone (manual steps) | [S1-install-ios.png](mockups/S1-install-ios.png) | [Key flows](EXPERIENCE.md#key-flows) |
| S01 Login | [S1-login.png](mockups/S1-login.png) | [Key flows](EXPERIENCE.md#key-flows) |
| S04 Course path | [Main.png](mockups/Main.png) | [Information architecture](EXPERIENCE.md#information-architecture) |
| S03 Course switcher sheet | [S1-switch.png](mockups/S1-switch.png) | [Information architecture](EXPERIENCE.md#information-architecture) |
| S05 Lecture video | [S1-video.png](mockups/S1-video.png) | [Component patterns](EXPERIENCE.md#component-patterns) |
| S07 Vocabulary | [S1-vocab.png](mockups/S1-vocab.png) | [Component patterns](EXPERIENCE.md#component-patterns) |
| S08 Quiz, answering ("Trả lời sau") | [S1-quizq.png](mockups/S1-quizq.png) | [Interaction rules](EXPERIENCE.md#interaction-rules) |
| S09 Quiz result per question | [S1-quiz.png](mockups/S1-quiz.png) | [State patterns](EXPERIENCE.md#state-patterns) |
| Pass celebration | [S1-pass.png](mockups/S1-pass.png) | [State patterns](EXPERIENCE.md#state-patterns) |
| A09 Lớp overview (admin landing) | [Admin-cohort.png](mockups/Admin-cohort.png) | [Key flows](EXPERIENCE.md#key-flows) |
| A05 Learner list | [Admin-list.png](mockups/Admin-list.png) | [Information architecture](EXPERIENCE.md#information-architecture) |
| A06 Create account modal | [Admin-form.png](mockups/Admin-form.png) | [Component patterns](EXPERIENCE.md#component-patterns) |

- **Style references (imports):** the admin template [Web administrativa (CMS) 2024](imports/figma-cms-list-page.png) and the learner kit [Speaker — Language Learning App](imports/speaker-book-screen.png), both Figma community files Thành copied; screenshots in [imports/](imports/).
- **Not drawn, built straight from the contract:** S02 set new password, S06 situation video, S10 account, S12 word review, S13 notes, A01–A04 course authoring, A07 learner detail, A08 Lớp list, A10 analytics, A11 admin accounts.
- **Mockup data is sample data.** Names, numbers and Chinese sentences are placeholders, not content.

## Open questions
None blocks the build. Thành confirmed this list on 2026-12-18.

| # | Question | Owner | Revisit when |
|---|---|---|---|
| UX-OQ-1 | **"Lớp" naming** for a cohort is provisional; changing it is a text change only. | Thành | Before admin website launch |
| UX-OQ-2 | **Pinyin or zhuyin (ㄅㄆㄇ)** on vocabulary cards and quiz (PRD OQ-2). The vocab card layout fits either. **Resolved 2026-12-22:** pinyin only (Thành). | Dũng | Before E02 content work |
| UX-OQ-3 | **Lesson notes format:** plain text, or text with bold and images (PRD OQ-5). **Resolved 2026-12-22:** bold, small headings, lists and images (Thành). | Thành, Dũng | When E02 slices lesson authoring |
| UX-OQ-4 | **Real web address** used in Zalo links and the install guide; mockups show none. | Thành | Before the first deploy |
| UX-OQ-5 | **Client review of the mockups.** Thành and Dũng both sign off; Thành shares the canvas with Dũng before build. **Resolved 2026-12-22:** Dũng reviewed the mockups (reported by Thành; no change request was passed on). | Thành | Before E01 build starts |
