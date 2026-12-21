---
title: "A learner's account stays on one phone and in their hands"
type: feature
ticket: 'story-a-learner-s-account-stays-on-one-phone-and-in-their-hands'
created: '2026-12-21'
status: built
baseline_revision: 'cdf4b9b6407e114b15967123687338eb49a86d19'
route: full
route_source: auto
risk: high
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts/arch-epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/tickets/epic-sign-in-accounts-cohorts/epic-sign-in-accounts-cohorts.md
  - _bmad-output/initiative-shuoba-v1/arch-spine-shuoba-v1/arch-spine-shuoba-v1.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/DESIGN.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/EXPERIENCE.md
  - _bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/mockups/S1-login.png
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Traces:** E01-REQ-07, E01-REQ-08, E01-REQ-10, E01-REQ-11, E01-REQ-42, E01-REQ-12, E01-REQ-17, E01-REQ-18, E01-REQ-19, E01-REQ-22, OKR-6, INV-1, BR-02, BR-03

**Problem:** Story 1 signs learners in, but one account still works on many phones, wrong passwords are never limited, and a learner cannot see or change their own phone number, password or log out.

**Approach:** Extend `auth-login` with the device limit and the 10-failures lockout (new migration 7 with `login_attempts` and small SQL helpers), then add S10 Tài khoản and the "session ended" and "forgot password" behaviour to the learner app, and the 7-day idle message to the admin website.

## Boundaries & Constraints

**Always:** INV-1 (the device limit and the session check live in the database; the project-wide Supabase session settings stay off), BR-02 (usernames unique, never edited), BR-03 (password 6+ characters), AD-25 (`ACCOUNT_LOCKED` and `WRONG_APP` only after a correct password), AD-23 (no names or phone numbers in logs). All screen text comes from the `vi` message files. Admin accounts have no device limit.

**Never:** admin password reset, device-limit change, locks, anonymization, audit triggers (story 1.4, ref 1.4); teacher accounts screen (story 1.5, ref 1.5); install guide changes (1.2); the bottom tab bar (later epics: S10 is reached from a link on S03).

## I/O & Edge-Case Matrix

| ID | Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----|----------|--------------|---------------------------|----------------|
| E01-REQ-10 | Second phone | Lan logs in on phone B while phone A has a session | Phone A's session row is deleted; phone B works | No error expected |
| E01-REQ-11 | Ended session | Phone A's old token asks for courses or her account | Database returns no rows or raises `SESSION_ENDED` | `SESSION_ENDED` |
| E01-REQ-42 | Phone A acts | Any data request fails with `SESSION_ENDED` | App returns to S01 with "Tài khoản vừa đăng nhập trên điện thoại khác. Hãy đăng nhập lại nếu đây là điện thoại của bạn." | Message cleared by the next login try |
| E01-REQ-07 | Lockout | 10 wrong passwords for one identifier within 15 minutes, then the right one | Refused with the minutes left; accepted 15 minutes after the last failure | `LOCKED_OUT` + `retry_after_seconds` |
| E01-REQ-07 | Fewer failures | 9 wrong, then the right one; or a success between failures | Login works; the failure count starts again | No error expected |
| E01-REQ-08 | Forgot password | Learner taps "Quên mật khẩu?" on S01 | Shows "Hãy liên hệ giáo viên để được cấp lại mật khẩu." | No error expected |
| E01-REQ-12 | Idle learner | Learner session untouched for 30 days | Still active | No error expected |
| E01-REQ-22 | Idle admin | Admin site opened after 7 days without use | Back to login with "Phiên đăng nhập đã hết hạn." | `SESSION_ENDED` |
| E01-REQ-17 | Change password | Right current password and a valid new one | Password replaced; learner stays signed in | No error expected |
| E01-REQ-17 | Wrong current password | Wrong current password | Refused; old password still works | `INVALID_CREDENTIALS` |
| E01-REQ-18 | Change phone | `+886912345678`, unused | Login phone replaced; old number answers "Sai tên đăng nhập hoặc mật khẩu"; new number works | `PHONE_INVALID` for bad input |
| E01-REQ-19 | Phone taken | Another learner's number | Message that the number is in use; nothing changes | `PHONE_TAKEN` |
| E01-REQ-17 | Log out | Learner taps "Đăng xuất" on S10 | Session ends; S01 shows | No error expected |

</frozen-after-approval>

## Code Map

- `supabase/functions/auth-login/{handler,index}.ts` -- add lockout check, attempt recording and device-limit call; deps are injected (tests use fakes). `supabase/functions/_shared/{accounts,http,supabase}.ts` -- add `device_limit` to `AccountRecord`; `errorResponse` takes `retry_after_seconds`.
- `supabase/migrations/2026121800000{1..6}_*.sql` -- latest is 6; add `20261221000007_login_lockout_and_account.sql`. `is_session_active()` (migration 4) already refuses ended sessions; `get_my_courses()` shows the `SESSION_ENDED` error pattern (errcode 28000).
- `supabase/tests/database/03_session_active.test.sql` -- fixture and `pg_temp.act_as()` helper to copy for the new pgTAP file.
- `packages/shared/src/errors.ts` -- `SESSION_ENDED` text; `makeError` already takes `retry_after_seconds`. `packages/shared/src/validation.ts` -- `validatePhone`/`validatePassword` reused as is.
- `apps/learner/src/{auth/AuthProvider.tsx,lib/api.ts,App.tsx,pages/*,i18n/vi.ts,lib/errorText.ts,main.tsx,test-utils.tsx}` -- learner app; `loadAccount` currently selects `accounts` directly (an ended session reads nothing there), so it moves to `get_my_account()`.
- `apps/admin/src/{auth/AuthProvider.tsx,lib/api.ts,pages/LoginPage.tsx,lib/errorText.ts}` -- admin site already has the text `login.sessionExpired` but nothing sets it.
- `docs/operations.md` -- Supabase dashboard settings table.

## Tasks & Acceptance

**Execution:**
- [x] `supabase/migrations/20261221000007_login_lockout_and_account.sql` -- `login_attempts` (RLS on, no policy), `record_login_attempt()`, `login_lockout_seconds()`, `end_oldest_sessions()` (service role only), `get_my_account()`, `change_my_phone()` -- E01-REQ-07, 10, 17, 18, 19
- [x] `supabase/tests/database/07_one_phone_and_phone_change.test.sql` -- pgTAP: oldest sessions removed, ended session reads nothing, 30-day learner session active, lockout seconds, phone change and taken -- E01-REQ-10, 11, 12, 07, 18, 19
- [x] `supabase/functions/auth-login/*`, `_shared/*` -- lockout before account lookup, record each attempt, end oldest sessions after success, return `retry_after_seconds` -- E01-REQ-07, 10
- [x] `packages/shared/src/errors.ts` + tests -- new `SESSION_ENDED` text -- E01-REQ-42
- [x] `apps/learner/src/lib/api.ts`, `auth/AuthProvider.tsx` -- `getMyAccount`, `changePhone`, `changePassword`; session-ended notice from any `SESSION_ENDED`; enable refetch on focus -- E01-REQ-10, 11, 42, 17, 18
- [x] `apps/learner/src/pages/{LoginPage,AccountPage,CourseListPage}.tsx`, `App.tsx`, `i18n/vi.ts`, `lib/errorText.ts` -- forgot password, notice banner, lockout minutes, S10 with link from S03 -- E01-REQ-07, 08, 17, 18, 19, 42
- [x] `apps/admin/src/{lib/api.ts,auth/AuthProvider.tsx,pages/LoginPage.tsx}` -- idle check on opening the site and expiry message -- E01-REQ-22
- [ ] Vitest in `auth-login/handler.test.ts` (fake clock), learner and admin test files -- every matrix row -- all
- [x] `docs/operations.md` -- keep Supabase "Time-box" and "Inactivity timeout" session settings off -- E01-REQ-12

**Acceptance Criteria:**
- E01-REQ-10: WHEN a learner signs in and the account then holds more sessions than `device_limit`, `auth-login` shall delete the oldest sessions so only the newest `device_limit` remain.
- E01-REQ-11: WHILE a session row is missing from `auth.sessions`, the database shall return no rows and raise `SESSION_ENDED` for `get_my_courses()` and `get_my_account()`.
- E01-REQ-12: WHILE a learner session is 30 days old, `is_session_active()` shall return true.
- E01-REQ-18: WHEN `change_my_phone()` succeeds, a lookup by the old number shall find no account.

## Implementation Notes

- Learner account is now read through `get_my_account()` (so an ended session raises `SESSION_ENDED`); the direct `accounts` select and `ACCOUNT_COLUMNS` were removed from the learner app.
- Learner log out uses `signOut({ scope: 'local' })` so only this phone's session ends.
- The admin idle check is browser-side (see Design Notes) and was flagged to Thành in the thread before building.
- pgTAP tests were written but could not run here (no Docker); they run in CI.

## Plan Change Log

## Review Triage Log

Quick review, 1 pass. Patched: success is recorded only after status and role checks (no session left behind if logging fails); admin site marks use on open (starts the idle clock for older sessions); learner changePassword returns to S01 if the re-login fails; added index for the 1-day purge; stale test header; SESSION_ENDED text test. Deferred (noted in PR): S10 does not notice an ended session until a save or return to S03; lockout counts are per identifier form (username and phone separately) as the plan says; wrong current password on S10 is not rate limited.

## Design Notes

- **Lockout (E01-REQ-07):** the identifier is normalized (phone to `+84…`, username lower case). `login_lockout_seconds(identifier)` looks at the failures since the last success, takes the newest 10, and returns `ceil(newest + 15 min - now())` only when those 10 span at most 15 minutes; else 0. Refused attempts are not recorded, so the lock does not grow. Rows older than 1 day are deleted inside `record_login_attempt()`. The app shows `ceil(seconds / 60)` minutes.
- **Device limit (E01-REQ-10):** `end_oldest_sessions(account_id, keep)` deletes `auth.sessions` rows ordered by `created_at` beyond `keep`; refresh tokens cascade. It runs after the new session exists. It is skipped for admin roles.
- **Session ended (E01-REQ-42):** the app treats the `SESSION_ENDED` error of any request as logout: sign out locally, clear caches, go to S01, show the notice. Window focus refetches `get_my_courses`, so phone A notices without a tap.
- **Admin idle (E01-REQ-22) — flag for Thành:** Supabase renews `refreshed_at` whenever the browser refreshes its token on opening, so the database rule alone never fires for a returning admin. The admin site therefore also keeps a "last used" time in the browser and signs out when it is older than 7 days. This is a browser-side check, not a server one; the database rule stays as the second layer.
- **Change password (E01-REQ-17):** reuse `account-set-password`; as in story 1 the old session ends, so the app signs in again with the username and the new password.

## Verification

**Commands:**
- `pnpm -r lint && pnpm -r test` -- expected: all Vitest tests pass
- `pnpm -r build` -- expected: both apps build
- `supabase test db` -- expected: all pgTAP tests pass (needs Docker; runs in CI)

**Manual checks (if no CLI):**
- Thành logs in as one learner on two phones: the first returns to login with the other-phone message. He then changes the phone number in Tài khoản and confirms the old number no longer logs in.
