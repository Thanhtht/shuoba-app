# E01 acceptance checklist: sign-in, accounts and cohorts

Marks each function of the client BRD (`docs/client-input/shuoba-brd-v1.md`, section 4) that epic E01 delivers as **Passed** or **Failed** (E01-REQ-43, OKR-1). "Automated" means the Vitest and pgTAP tests on `main`; "Live" means a person checked it on the deployed dev sites. A pgTAP test runs only in CI (no Docker in the build container).

Last updated: 2026-12-21 (story 1.4).

| BRD | Function | Result | Evidence | Live check |
|-----|----------|--------|----------|------------|
| HV-01 | Learner login (username or phone, error text, stays signed in) | Passed | `auth-login` and learner login tests; stored session restored on start-up | Thành, 2026-12-21 (phone) |
| HV-02 | Forced password change on first login and after a reset | Passed | `account-set-password` and set-password tests; reset sets `must_set_password` (`reset_password_records`, pgTAP `08`) | First login: Thành, 2026-12-21. After a reset: not yet |
| HV-03 | Change password, log out (S10) | Passed | Account page tests (story 1.3) | Not yet recorded |
| HV-04 | Courses assigned to the learner (list only) | Passed for the list; the "Đã học x/y bài" bar is not in E01 | `get_my_courses()` tests; expired and ending-soon tests (story 1.4) | Course list: Thành, 2026-12-21 |
| HV-11 | Install guide for iPhone and Android | Passed | Install gate and guide tests (story 1.2) | Not yet recorded |
| QT-06 | Create a learner account with a generated 8-character temporary password shown to copy | Passed | `admin-create-account` and learner-form tests | Thành, 2026-12-21 |
| QT-07 | Assign and remove a course for a learner | Passed | `enroll_learner`, remove, new end date (admin tests, pgTAP `08`) | Not yet: Thành's Verify path of story 1.4 |
| QT-08 | Reset a learner's password to a new temporary one | Passed | `admin-reset-password` tests; reset dialog test | Not yet: Thành's Verify path of story 1.4 |
| QT-10 | Find a learner, edit the name, delete the account | Passed for search, detail and anonymize. Name editing has no screen | Learner list, detail and anonymize tests | Not yet |

## Differences from the BRD, decided later

- Course access has an end date per enrollment (INV-4); the BRD said courses have no time limit.
- One active phone per account by default, with a teacher-set limit (INV-1); the BRD allowed many devices.
- Deleting a learner anonymizes the account and keeps learning records (AD-18, BR-13); the BRD said to delete the progress.

## Open items

- QT-10 "edit the name" has no screen yet. Raise it with the product owner before E01 is accepted.
- Rows marked "Not yet" need a live check by Thành before E01 is accepted.
