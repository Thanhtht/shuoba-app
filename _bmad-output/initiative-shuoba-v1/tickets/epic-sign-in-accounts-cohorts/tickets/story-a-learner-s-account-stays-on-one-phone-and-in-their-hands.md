---
id: 3
type: story
title: "A learner's account stays on one phone and in their hands"
parent: epic-sign-in-accounts-cohorts
covers: [E01-REQ-07, E01-REQ-08, E01-REQ-10, E01-REQ-11, E01-REQ-42, E01-REQ-12, E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-22]
okrs: [OKR-6]
invariants: [INV-1, BR-02, BR-03]
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-login.png
after: [1]
refined: true
hitl: false
risk: high
---

# A learner's account stays on one phone and in their hands

## Description

One account works on one phone at a time, so learners cannot share accounts, and learners look after their own account: phone number, password and log out. Repeated wrong passwords pause logins briefly instead of locking learners out for good, which keeps password help low (OKR-6).

## Requirements

**One phone at a time**
- **E01-REQ-10 — One active device:** WHEN a learner signs in, the `auth-login` function shall end the account's oldest sessions above its device limit.
- **E01-REQ-11 — Ended session refused:** IF a learner's session has ended, THEN the database shall refuse every data request from that session.
- **E01-REQ-42 — Session ended message:** IF the system refuses an ended session, THEN the learner app shall return to S01 with "Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn."
- **E01-REQ-12 — No time limit:** The system shall keep a learner session open until logout, a newer login above the device limit, a password reset or an account lock.
- **E01-REQ-22 — Admin idle limit:** IF an admin session has not been refreshed for 7 days, THEN the admin website shall return to login with "Phiên đăng nhập đã hết hạn."

**Wrong passwords**
- **E01-REQ-07 — Temporary lockout:** IF an identifier has 10 failed logins within 15 minutes, THEN the `auth-login` function shall refuse that identifier for 15 minutes.
- **E01-REQ-07 — Wait time shown:** WHILE an identifier is refused, the learner app shall show the minutes left before the next try.
- **E01-REQ-08 — Forgot password:** WHEN a learner taps "Quên mật khẩu?", the learner app shall show "Hãy liên hệ giáo viên để được cấp lại mật khẩu."

**Tài khoản (S10)**
- **E01-REQ-17 — Account details:** The learner app shall show the learner's full name, username and phone number on S10.
- **E01-REQ-17 — Change password:** WHEN a learner enters the current password and a valid new one, the system shall replace the password.
- **E01-REQ-17 — Wrong current password:** IF the current password is wrong, THEN the system shall refuse the change and keep the old password.
- **E01-REQ-17 — Log out:** WHEN a learner taps log out, the system shall end that session.
- **E01-REQ-17 — After log out:** WHEN the session ends by log out, the learner app shall show S01.
- **E01-REQ-18 — Change phone number:** WHEN a learner saves a new valid, unused phone number, the system shall replace the old login phone with it.
- **E01-REQ-18 — Old number stops:** IF a learner signs in with a replaced phone number, THEN the system shall answer "Sai tên đăng nhập hoặc mật khẩu".
- **E01-REQ-19 — Phone taken:** IF the new phone number belongs to another account, THEN the learner app shall say the number is already in use.

## Invariants & Boundaries

- Binding invariants: `INV-1` (one active device), `BR-02` (unique login names), `BR-03` (password strength).
- The device limit and the session check live in the database (AD-5); the project-wide Supabase session settings stay off.
- Admin accounts have no device limit (AD-5).
- Must not build here: admin password reset and device-limit change (story 4).
- The username shown on S10 cannot be edited (BR-02a).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E01-REQ-10, E01-REQ-42 | Log in as Lan on phone A, then on phone B | Phone A's next action returns to S01 with the other-phone message; phone B works | Thành, two phones; automated test |
| E01-REQ-11 | Request course data with phone A's old token | Database refuses | Database test |
| E01-REQ-07 | 10 wrong passwords in 15 minutes, then the right one | Refused with minutes left; works after 15 minutes | Automated test with a fake clock |
| E01-REQ-12 | Learner session left idle 30 days | Still signed in | Automated test with a fake clock |
| E01-REQ-22 | Admin session idle 7 days | Back to login with the expiry message | Automated test with a fake clock |
| E01-REQ-18 | Change phone to `+886912345678`, log in with old number, then new | Old number refused; new number works | Automated test |
| E01-REQ-19 | Change phone to another learner's number | "Số điện thoại đã được dùng" style message, no change | Automated test |
| E01-REQ-17 | Change password with a wrong current password | Refused; old password still works | Automated test |

Verify: Thành logs in as one learner on two phones and sees the first phone sent back to login with the other-phone message; then he changes the learner's phone number in Tài khoản and confirms the old number no longer logs in.

## References

- parent — _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md, section Requirements
- architecture — _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md (AD-4, AD-5)
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md#state-patterns, #key-flows (Lan forgets her password, Lan moves to Taiwan), #information-architecture
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
- design — _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-login.png

## Notes

- Decision: 2026-12-18 — S10 Account is built from EXPERIENCE.md without a mockup (ux-system Artifacts and handoffs).
- High risk because the one-phone rule is what stops account sharing; extra check: a database test proves an ended session reads nothing, not only that the app shows the message.
