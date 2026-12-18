---
name: ShuoBa
description: Shared behavior contract for the ShuoBa learner app and admin website: navigation, component behavior, states, interaction, voice and key flows.
status: draft
updated: "2026-12-18"
---

# ShuoBa — Experience

Visual tokens are in [DESIGN.md](DESIGN.md). Where a mockup on the [design canvas](https://claude.ai/artifact/DCGsKhUYmHLzPQ5TA346Zt) disagrees with this file or DESIGN.md, these files win. Screen ids S01–S11 and A01–A07 come from the [client BRD](../../../docs/client-input/shuoba-brd-v1.md); new screens continue the numbering (S12+, A08+).

## Information architecture

### Learner app (phone, PWA)

Bottom tab bar with three tabs, always visible after login except inside the full-screen video player.

| Tab | Screen | What it holds |
|---|---|---|
| **Khoá học** (home) | **S04 Course path** | The current course: course switcher in the header, course progress ("Đã học x/y bài"), a "Học tiếp" card for the next lesson, and the ordered lesson path (done, current, locked) |
| **Ôn từ vựng** | **S12 Word review** | Flip cards shuffled across lessons the learner has opened (should-have, PRD scope) |
| **Tài khoản** | **S10 Account** | Full name, username, phone number (changeable), change password, install guide (S11), log out |

- **No separate course list screen.** The BRD's S03 "Khoá học của tôi" becomes the **course switcher sheet (S03)** opened from the course name in the S04 header (Thành, 2026-12-18). It lists every enrollment with course name, cohort, access end date and progress; expired enrollments show greyed with "Hết hạn". WHEN the learner picks a course, the app shows that course's path and remembers it for the next launch. IF the learner has exactly one enrollment, THEN the header shows no switcher arrow.
- **Lesson screen (S05–S09 merged).** Opening a lesson shows one screen with a close button and lesson progress bar on top, the lesson title, and **step chips**: Bài giảng (S05), Tình huống (S06), Từ vựng (S07), Ghi chú (S13, lesson notes), Kiểm tra (S08). Learners can tap any step at any time; the bottom "Tiếp tục" button moves to the next step. The quiz result (S09) appears inside the Kiểm tra step after submission.
- **Taps to a video:** home → tap the current lesson (or "Học tiếp") → the lecture video is ready to play: 2 taps (BRD limit 3).
- **Outside the tabs:** S01 Login (username or phone + password), S02 Set new password (blocks every other screen while required, BR-04), S11 Install guide (shown automatically when the app is opened in a browser and is not installed; also reachable from Account).
- **Admin functions:** none (INV-3).

### Admin website (computer)

Left sidebar, grouped as in the admin template. After login every admin lands on **Lớp** (Thành, 2026-12-18), because the daily job is seeing who falls behind.

| Group | Item | Screens |
|---|---|---|
| **Học viên** | **Lớp** (landing) | A08 Cohort list → A09 Cohort overview: every learner's progress and last study date, Excel export, extend access for one learner |
| | **Danh sách học viên** | A05 Learner list (search by name, username or phone; filter by cohort and status) → A07 Learner detail (enrollments with access end dates, progress per course with best scores, reset password, device limit) |
| | (button) **Thêm học viên** | A06 Create account modal → shows the login details to copy and send by Zalo |
| **Nội dung** | **Khoá học** | A01 Course list → A02 Course detail (ordered lessons with counts of videos, words and questions) → A03 Lesson detail with tabs: Video, Từ vựng, Câu hỏi (A04 question editor), Ghi chú; "Xem như học viên" preview (QT-11) |
| **Tổng quan** | **Phân tích** | A10 Analytics: funnel login → course → video → quiz → pass, active learners, errors (E05) |
| **Hệ thống** | **Tài khoản quản trị** | A11 Admin accounts: create, lock, unlock teacher accounts. Visible to super_admin only |

- **Modals:** create and edit forms open as a centered modal over the current page (template style). At most one modal plus one confirmation dialog on top of it.
- **Breakpoints:** designed for 1280–1440 px wide. Below about 1024 px the sidebar collapses to icons; below about 800 px it stacks above the content. Tables scroll sideways inside their card.
- **Roles:** admin sees every item except Tài khoản quản trị; super_admin sees all.
