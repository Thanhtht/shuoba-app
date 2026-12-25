---
name: ShuoBa
description: Shared behavior contract for the ShuoBa learner app and admin website: navigation, component behavior, states, interaction, voice and key flows.
status: final
updated: "2026-12-25"
---

# ShuoBa — Experience

Visual tokens are in [DESIGN.md](DESIGN.md). Where a mockup on the [design canvas](https://claude.ai/artifact/DCGsKhUYmHLzPQ5TA346Zt) disagrees with this file or DESIGN.md, these files win. Screen ids S01–S11 and A01–A07 come from the [client BRD](../../../docs/client-input/shuoba-brd-v1.md); new screens continue the numbering (S12+, A08+).

## Information architecture

### Learner app (phone, PWA)

Bottom tab bar with three tabs, always visible after login except inside the full-screen video player.

| Tab | Screen | What it holds |
|---|---|---|
| **Khoá học** (home) | **S04 Course path** | The current course: course switcher in the header, course progress ("Đã học x/y bài"), a "Học tiếp" card for the next lesson, and the ordered lesson path (done, current, locked) |
| **Ôn từ vựng** | **S12 Word review** | Flip cards shuffled across the open lessons of the current course (should-have, PRD scope); see Component patterns |
| **Tài khoản** | **S10 Account** | Full name, username, phone number (changeable), change password, install guide (S11), log out |

- **No separate course list screen.** The BRD's S03 "Khoá học của tôi" becomes the **course switcher sheet (S03)** opened from the course name in the S04 header (Thành, 2026-12-18). It lists every enrollment with course name, cohort, access end date and progress; expired enrollments show greyed with "Hết hạn". WHEN the learner picks a course, the app shows that course's path and remembers it for the next launch. IF the learner has exactly one enrollment, THEN the header shows no switcher arrow.
- **Lesson screen (S05–S09 merged).** Opening a lesson shows one screen with a close button and lesson progress bar on top, the lesson title, and **step chips** in the order Video, Từ vựng, Ghi chú, Kiểm tra: Video (S05 and S06 merged: all lecture and situation videos in ONE list, in the order the teacher set in the CMS; each part shows its type, Bài giảng or Tình huống, as a small label; Thành, 2026-12-23), Từ vựng (S07), Ghi chú (S13, lesson notes), Kiểm tra (S08). Learners can tap any step at any time; the bottom "Tiếp tục" button moves to the next step. The quiz result (S09) appears inside the Kiểm tra step after submission.
- **Taps to a video:** home → tap the current lesson (or "Học tiếp") → the lecture video is ready to play: 2 taps (BRD limit 3).
- **Outside the tabs:** S01 Login (username or phone + password), S02 Set new password (blocks every other screen while required, BR-04), S11 Install guide (shown automatically when the app is opened in a browser and is not installed; also reachable from Account), S14 Open in browser (shown when the link opens inside Zalo or another in-app browser).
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

## Component patterns

Behavior of shared components. Visual specs are in [DESIGN.md#components](DESIGN.md#components).

- **Primary button:** one per screen, full width in the learner app, at the bottom of the content. WHILE an action is running, the button shows a small spinner and ignores further taps.
- **Lesson path row:** done rows open the lesson for review; the current row opens the lesson; **locked rows can be tapped** and show a short hint "Học xong Bài {n} để mở bài này" (Thành, 2026-12-18; replaces the BRD's "cannot be tapped"). The server still refuses locked content (BR-14).
- **Course switcher sheet:** opens from the course name with a down arrow; lists enrollments; closes by tapping outside, swiping down or choosing a course.
- **Step chips:** the active step is red; finished steps show a green check on a yellow tint (kept on the phone only, not part of course progress); chips scroll sideways when they do not fit.
- **Video player:** own controls (play or pause, seek bar, time, full screen); full screen fills the page and asks the learner to rotate the phone; on an iPhone held upright, the app turns a landscape video by 90 degrees (Thành, 2026-12-24); no download, picture-in-picture or casting; the username watermark stays visible in every mode (INV-2, AD-7): one fixed in the bottom right corner and one that moves about every 30 seconds (Thành, 2026-12-24). The player remembers the position on this phone and resumes from it. WHEN a part ends, the next part is suggested but never plays by itself.
- **Word card and audio button:** tapping the audio button or the card plays the pronunciation once; tapping again replays from the start; the playing card gets a yellow tint and red border.
- **"Đã học xong" button:** on the last step of a lesson without a quiz; available at any time, asks once for confirmation, cannot be undone; then the button "Bài tiếp theo" appears (Thành, 2026-12-23).
- **Continue card, course finished:** WHEN every lesson is done, the card reads "Bạn đã học hết {n} bài. Ôn lại từ vựng nhé" and opens S12 (Thành, 2026-12-23).
- **Flip card (S12):** the front shows only the Chinese characters; a tap shows pinyin, meaning and the audio button, with the buttons "Đã nhớ" and "Chưa nhớ". Words marked "Chưa nhớ" come back at the end of the round. A round has up to 20 words and ends with "Ôn lượt nữa". Nothing is stored (Thành, 2026-12-24). No mockup exists; use the word card look.
- **Answer option:** one choice per question; after submission each chosen or correct option shows ✓ Đúng or ✗ Sai with color (BR-09: correct answers appear only after submission).
- **Pass celebration (S09):** WHEN a quiz score reaches 80% or more, the app shows a full-screen celebration with the text **"Chúc mừng bạn đã vượt qua bài kiểm tra! Bài học tiếp theo đã sẵn sàng"** (Thành's wording, 2026-12-18), the score, a short confetti animation of about 1.5 seconds in brand red and yellow, **no sound**, and the buttons "Học bài tiếp theo" (primary) and "Xem lại bài làm". WHILE the phone's reduce-motion setting is on, the app shows the screen without the animation.
- **Celebration variants (S09):** WHEN the pass finishes the course, the text is "Chúc mừng bạn đã hoàn thành khoá học!" and "Học bài tiếp theo" is hidden. WHEN the lesson was already completed, a pass shows the result without the celebration (Thành, 2026-12-25).
- **Kiểm tra step after an attempt:** shows the best score, "Xem lại bài làm gần nhất" and "Làm lại" (Thành, 2026-12-25).
- **Learner status in a Lớp (A09):** Đang học (studied in the last 7 days), Chậm tiến độ (7 days or more without study), Chưa đổi mật khẩu, Đã học xong, Đã khoá, Hết hạn. Study means a completed lesson or a submitted quiz (Thành, 2026-12-25).
- **Admin table:** rows open the detail page; the edit icon opens the edit modal; filters sit top right as quiet text links ("Lớp: Tất cả").
- **Admin modal:** title, close button, sections with headings, two-column boxed fields, buttons bottom right (secondary "Huỷ", primary action). Pressing Escape or "Huỷ" with unsaved changes asks for confirmation.
- **Confirmation dialog:** small modal with a plain question, the consequence in one sentence, "Huỷ" and a red action button named by its verb ("Ẩn khoá học", "Cấp lại mật khẩu").
- **Toast:** short confirmation at the bottom (learner app) or top right (admin), disappears after 4 seconds.

## State patterns

| State | Learner app | Admin website |
|---|---|---|
| **Loading** | Grey placeholder shapes in the layout of the content; no full-screen spinner | Same, inside the card or table |
| **Empty** | No enrollment: "Bạn chưa có khoá học nào. Hãy liên hệ giáo viên." Lesson without vocabulary or notes: the step chip is hidden | Large centered sentence with a primary button, as in the template ("Chưa có lớp nào. Tạo lớp đầu tiên") |
| **Offline** | A thin bar under the header: "Mất kết nối mạng. Kiểm tra wifi hoặc 4G." The app shell opens from cache; videos show "Thử lại" | Same bar; saving is disabled until the connection returns |
| **Error** | Video fails: "Không phát được video." with "Thử lại". Other failures: toast with the mapped message for the error code | Inline field errors under the field; page errors in a red-tinted box with the next step |
| **Session ended** (newer login on another device, INV-1) | Back to S01 with "Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn." | Admin session older than 7 days idle: back to login with "Phiên đăng nhập đã hết hạn." |
| **Must set password** (BR-04) | Only S02 is reachable | — |
| **Access ending soon** (resolves PRD OQ-6) | From 7 days before the access end date, a yellow bar on the course path: "Khoá học hết hạn ngày {date}. Hãy báo giáo viên nếu cần gia hạn." (Thành, 2026-12-18) | Cohort overview marks learners whose access ends within 7 days |
| **Access expired** (INV-4) | The course shows greyed in the switcher with "Hết hạn"; opening it shows "Khoá học đã hết hạn ngày {date}. Hãy liên hệ giáo viên để gia hạn." | Status pill "Hết hạn" |
| **Locked lesson** | Hint on tap (see Component patterns) | Admins see every lesson (BR-14) |
| **Audio pending** (AD-8) | Audio button disabled with "Đang tạo âm thanh" | Word row shows "Đang tạo âm thanh" until the file exists |
| **Permission** | — | Items for super_admin only are hidden from admins, not shown disabled |

## Interaction rules

- **Taps, not gestures:** every action has a visible button. Swipes (closing a sheet, scrolling chips) are shortcuts only, never the only way.
- **No autoplay sound:** audio plays only when the learner taps; videos start only on tap.
- **Resume:** the app reopens on the last course; videos resume from the last position; an unfinished quiz keeps its chosen answers while the learner stays in the lesson and starts again after leaving it.
- **Quiz, one question per screen** (Thành, 2026-12-18): the header shows "Câu {n}/{total}". Each screen has the answer options, a primary "Câu tiếp theo" button (active after choosing) and a secondary **"Trả lời sau"** button that skips to the next question. After the last question the app returns to the first unanswered one. WHEN every question has an answer, the app shows a review list of all questions with the chosen answers; the learner can tap a question to change it, then taps **"Nộp bài"**. The learner cannot submit while any question is unanswered (HV-09).
- **After submission:** the result shows the score, then each question with ✓ Đúng or ✗ Sai, the correct answer and the teacher's explanation when one exists (Thành, 2026-12-25). Percentages are rounded down. A score of 80% or more shows the pass celebration first; a lower score shows "Bạn đạt {score}%. Cần 80% để qua bài. Xem lại video và từ vựng rồi làm lại nhé." with "Làm lại" and "Xem lại bài học". Retakes are unlimited; from the second attempt on, questions and answers are shuffled (Thành, 2026-12-25).
- **Touch targets:** at least 44 × 44 px in the learner app (BRD); primary buttons 52 px high.
- **Destructive or lasting admin actions** (hide, close, reset password, change access date, change device limit) always ask for confirmation (BR-13).
- **Admin forms** validate when a field loses focus and again on save; the first invalid field gets focus.

## Voice and microcopy

- **Learner app:** address the learner as **"bạn"** (Thành, 2026-12-18). Short, warm, everyday Vietnamese; one idea per sentence; no technical words ("Mất kết nối mạng", never "Lỗi network"). Error messages say what happened and what to do next. Buttons are verbs: "Học tiếp", "Tiếp tục", "Nộp bài", "Làm lại".
- **Admin website:** neutral and precise; buttons name the result ("Tạo tài khoản", "Xuất Excel", "Cấp lại mật khẩu").
- **Names:** a learner group is called **"Lớp"** in every screen and export (Thành, 2026-12-18, provisional; the data noun stays Cohort). Course = "Khoá học", lesson = "Bài", lecture video = "Bài giảng", situation video = "Tình huống", vocabulary = "Từ vựng", lesson notes = "Ghi chú", quiz = "Kiểm tra".
- All text lives in the `vi` message file (arch-spine conventions); no text is written inside screens.

## Accessibility floor

No formal WCAG target (Thành, 2026-12-17). The floor every screen meets:
- Body text at least 16 px in the learner app; Chinese at least 38 px on word cards and 30 px in quiz questions.
- Text contrast at least 4.5:1 (all DESIGN.md text pairs measured).
- Color is never the only signal: right and wrong, done and locked, statuses all carry an icon or a word.
- Icons in the tab bar carry text labels.
- WHILE the phone's reduce-motion setting is on, the app skips the confetti and other animations.
- Real buttons and links in markup, so screen readers and keyboards work on the admin website.

## Key flows

Protagonists: **Lan**, a learner on a cheap Android phone who is going to work in Taiwan; **Cô Hà**, a teacher with an admin account on a laptop.

### Lan's first day (PRD UJ-1 — First day of a new learner)
1. Cô Hà creates Lan's account in a Lớp and sends the link, username and one-time password by Zalo.
2. Lan taps the link in Zalo. IF it opens in Zalo's in-app browser (which cannot install apps), THEN the app shows **S14 Open in browser** first: steps to tap ⋯ → "Mở bằng trình duyệt", a "Sao chép link" button as fallback, and "Bỏ qua, học luôn ở đây".
   In Chrome or Safari, because the app is not installed, the **install guide (S11) shows before login**, with a secondary "Bỏ qua, dùng trên trình duyệt" link. Reason: on iPhone the installed app keeps separate storage, so logging in before installing would force a second login.
   - **Android:** one primary button "Cài ứng dụng" opens the phone's own install dialog (the browser's install prompt); Lan taps "Cài đặt". Manual steps show only behind "Nút không hoạt động? Xem cách cài thủ công", or when the browser offers no prompt.
   - **iPhone:** Safari has no install prompt for web apps, so the guide shows three illustrated steps (Chia sẻ → Thêm vào MH chính → Thêm) with an arrow toward Safari's share button.
3. Lan opens the app from her home screen and logs in with her username or phone and the one-time password.
4. The app requires a new personal password before anything else.
5. Lan lands straight on the course path of her only course, with "Học tiếp" on Bài 1.
6. She watches the lecture and situation videos, studies vocabulary with audio, reads the notes, then takes the quiz.
7. **Climax:** she scores 80% or more; the pass celebration shows "Chúc mừng bạn đã vượt qua bài kiểm tra! Bài học tiếp theo đã sẵn sàng" with confetti, and Bài 2 unlocks on the path.

Failure paths: wrong password shows "Sai tên đăng nhập hoặc mật khẩu" and, after 10 failures in 15 minutes, a lockout message with the wait time; an expired one-time password tells her to contact the teacher; no enrollment shows the "chưa có khoá học" empty state.

### Lan reviews at home (PRD UJ-2 — Review between classes)
1. Lan opens the app; it opens the course she used last, at the lesson and video position where she stopped.
2. She finishes the next lesson and fails the quiz (below 80%).
3. The result screen marks each answer ✓ Đúng / ✗ Sai and offers "Xem lại bài" and "Làm lại".
4. She reviews the video and words, retakes the quiz (**no limit on retakes, no waiting time**) and passes.
5. She opens "Ôn từ vựng" and reviews flip cards shuffled across all unlocked lessons.

Failure paths: lost network mid-video shows the offline banner and a "Thử lại" button; lost network at quiz submit keeps her answers on the phone and retries when she taps "Nộp bài" again.

### Lan forgets her password (BRD rule: accounts are created and reset by admins only)
1. On the login screen Lan taps "Quên mật khẩu?".
2. The app shows "Hãy liên hệ giáo viên để được cấp lại mật khẩu." No self-service reset in v1.
3. Cô Hà opens Lan in the admin website and taps "Cấp lại mật khẩu" (with confirmation); a new one-time password shows once for copying to Zalo.
4. Lan logs in with it and must set a new personal password.

### Lan moves to Taiwan (PRD UJ-6 — Learner moves to Taiwan)
1. Lan logs in on her new phone with her username or old phone number.
2. Her old phone's session ends; if she opens it, it shows "Tài khoản vừa đăng nhập trên điện thoại khác".
3. In Tài khoản she changes her phone number; the old number stops working as a login.
4. She continues the course; from 7 days before her access end date, the home screen shows the expiry reminder.

### Cô Hà prepares a course (PRD UJ-3 — Admin prepares a course)
1. In Khoá học, she creates a course and its lessons.
2. She uploads the lecture and situation videos; each upload shows progress and a clear error (too large, wrong format, network) with a retry.
3. She pastes the word list; rows show "Đang tạo âm thanh" until audio is ready, and a failed row offers "Tạo lại".
4. She writes the quiz questions and lesson notes.
5. **Climax:** she taps "Xem như học viên" and walks the lesson exactly as Lan will see it.

### Cô Hà runs a Lớp (PRD UJ-4 — Admin runs a cohort; UJ-5 — Admin finds where learners get stuck)
1. After login she lands on Lớp and opens her current Lớp.
2. The overview shows each learner's progress and last study date; learners who have not studied for a while stand out with a status pill.
3. She reminds slow learners in class, then exports the Lớp to Excel.
4. When a learner needs more time, she opens that learner and extends the access end date (with confirmation).
5. For the bigger picture she opens Phân tích and reads the funnel (login → course → video → quiz → pass) to see the largest drop.
