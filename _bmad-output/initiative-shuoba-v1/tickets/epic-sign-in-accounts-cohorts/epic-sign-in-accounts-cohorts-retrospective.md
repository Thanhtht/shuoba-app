---
epic: epic-sign-in-accounts-cohorts
date: 2026-12-22
verdict: accepted-with-open-items
criteria: declared
headless: false
---

# Retrospective: Sign-in, accounts and cohorts

## Epic summary

All five stories are `done`; none is unfinished or waiting at `built`.

| Story | Merged in | Live check by Thành |
|---|---|---|
| 1.1 Teacher enrolls a learner who logs in | #11, #12, #13, fixes #19, #20 | 2026-12-21, phone |
| 1.2 Install from a Zalo link | #22 | 2026-12-21, real Android and iPhone |
| 1.3 One phone, learner account | #25 | 2026-12-21, two devices |
| 1.4 Teacher manages learners | #27, name edit #29 | 2026-12-21; name edit not recorded |
| 1.5 Center owner manages teachers | #30, fixes #34 | 2026-12-22 |

**Range:** `7294238..1bc75da`, 25 squash commits. Per-story ranges were not used: the baseline of story 1.2 (`55e75eb`) is a pre-squash commit, and hosting work sits between stories.

**Trace:** every E01 requirement is covered by a story and every OKR is mapped. The tool reports two minor gaps: `BR-02a` (its parser ignores letter suffixes) and a wrong mockup path (`S1-switch.png`) in the plan of story 1.4.

**Evidence read:** epic file, five plans, migrations 2 to 8, all Edge Functions, auth and API code of both apps, CI runs, deploy runs, the live sites, and the project threads of stories 1.2 to 1.5.

**Evidence missing or narrowed**
- The live backend was not called in this review: the review environment does not allow its host. Live backend evidence is Thành's own checks.
- The code review was one inline pass, not several independent reviewers. UI components were sampled, not read in full.
- No earlier retrospective exists.

## Findings

### Defects

| # | Finding | Source | Disposition |
|---|---|---|---|
| F1 | **A phone number typed with spaces or dots cannot log in.** Account creation accepts `0912 345 678` and stores `+84912345678`. Login treats the same text as a username and answers "Sai tên đăng nhập hoặc mật khẩu". Confirmed by running both functions. | `isPhoneIdentifier` and `normalizePhone` in `packages/shared/src/validation.ts` | Fix now |
| F2 | **The seed step of the deploy workflow is not safe for a public repository.** It writes a one-time password and the account details it was given into the job log. Its comment still says "private repository". | Seed job in `.github/workflows/deploy-dev.yml` | Fix now |
| F3 | **A `super_admin` who forgets the password has no recovery path.** The arch-epic promises a repo script; it does not exist. There is one `super_admin` today. | arch-epic account rules; `supabase/seed/` holds only `create-center.ts` | Fix before real learners |
| F4 | **Learner lists and Lớp counts go wrong without an error above 1,000 active enrollments.** The admin site reads all rows and counts them in the browser, while the API returns at most 1,000 rows. The year-one plan is about 300 learners. | `listCohorts`, `listLearners` in `apps/admin/src/lib/api.ts`; `max_rows` in `supabase/config.toml` | Defer to epic-quizzes-progress-monitoring, which rebuilds the Lớp overview |

### Verification gaps

| # | Finding | Source | Disposition |
|---|---|---|---|
| F5 | **The end-to-end test has never run against a real backend.** Its secrets are empty, so the job skips the test and still shows green. | CI job 157365405100: `VITE_SUPABASE_URL` and `E2E_*` empty | Fix now |
| F6 | **Three recent CI runs on `main` ended red for reasons outside the app code.** Android: a Maven repository error. iOS: no macOS runner was available. An earlier iOS run failed at the simulator step, cause not established. The app code is the same in `36abf6a` (iOS passed) and `1bc75da` (Android passed). | Runs 50970705656, 50973820166, 50951049633 | Accept; look again if the same step fails twice in a row |

### Accepted limits

- The 7-day admin idle rule is checked in the browser when the site opens (plan 1.3).
- Lockout counts username and phone separately; a wrong current password on S10 is not limited (plan 1.3).
- The first-login password rule (BR-04) is enforced by the apps, not by the database functions.
- After a password reset the old phone shows the "other phone" message (plan 1.4).

### Aggregate views

- **Size:** the largest source file is `apps/admin/src/lib/api.ts` (472 lines). It is one flat list of calls and still readable. Split it by subject when epic-course-content adds its calls.
- **Duplication:** `functionError`, `invoke` and `ApiError` are copied in both apps' `api.ts`. Move them to a shared file when next edited.
- **Architecture:** a search of both apps' source found no import between them; both use `packages/shared`.
- **Spec drift:** hosting moved from Netlify to Cloudflare Pages. This change updates the arch spine; the PRD, the initiative file, section 1 of `docs/operations.md` and the unused `netlify.toml` files still name Netlify.

## Behavior verification

On 2026-12-22, in a real browser against the live sites:
- Zalo browser identity: the "open in browser" screen shows.
- Android and iPhone identities: the install guide shows the right steps, and skip leads to login.
- "Quên mật khẩu?" shows the contact-teacher text.
- `/account` (learner) and `/admins` (admin) without a session both lead to login.

Automated: 235 unit tests pass on `1bc75da`; 113 database tests pass in CI on `36abf6a`, and the database job passed again on `1bc75da`.

Not exercised here: login and every signed-in screen on the live backend.

## Previous-retro follow-through

Nothing to follow: this is the first epic, so no earlier file exists.

## Action items

Status on 2026-12-22, after Thành approved this document:
- **Done:** A1, A2 and A3 in #37; A5, live checks passed by Thành. The A3 reset job has not been run on the real project.
- **Partly done:** A4. The job now shows "skipped" when it does not run; the test account and the four secrets are still missing, so the end-to-end test is still not run.
- **Open:** A6.
- **Process rules:** L1, L2, L3 and L5 are in `CLAUDE.md` (#37).

| # | Action | Owner |
|---|---|---|
| A1 | Accept spaces, dots and dashes in a phone number at login, with a test; redeploy `auth-login` (F1) | Claude, build thread |
| A2 | Change the seed step so its log holds no password or personal details, and clean up old logs (F2) | Claude; Thành approves any deletion |
| A3 | Add the `super_admin` password reset script and its steps in `docs/operations.md` (F3) | Claude, build thread |
| A4 | Create a test teacher account and add the four end-to-end secrets; make the job say clearly when it skipped the test (F5) | Thành adds secrets; Claude changes the job |
| A5 | Live check of HV-03 (change password, log out) and QT-10 (edit name) | Thành |
| A6 | Finish the Netlify cleanup: documents, `netlify.toml`, and the two old sites that still react to pull requests | Claude; Thành turns the sites off |

**Process lessons**

| # | What happened | Proposed rule |
|---|---|---|
| L1 | Thành tested story 1.3 before its backend was deployed, and saw the old behavior. | Deploy the backend to development before asking Thành to test. |
| L2 | Story 1.5 shipped without the forced first-login password, a rule already decided on 2026-12-18. Thành found it. | Before a pull request, check each decision in the epic's Notes against the build, not only the requirement list. |
| L3 | A skipped test looked like a passed test for the whole epic. | Report skipped checks as "not run". |
| L4 | Two free plans ran out during the epic (Netlify credits, GitHub Actions minutes). | Already a rule in `CLAUDE.md`. |
| L5 | `CLAUDE.md` says each push to a pull request costs two Cloudflare builds. Previews are now off, so only a merge to `main` does. | Correct the line. |

## Decision records

No new record is proposed. The hard-to-reverse decisions of this epic are already in the arch spine and the arch-epic.

## Acceptance verdict

**Accepted with open items**, judged against the declared `Done when`:

| Criterion | Result | Evidence |
|---|---|---|
| Admin creates a cohort and a learner, who logs in on a phone and sees the course | Met | Thành, 2026-12-21 |
| A login on a new phone ends the first session | Met | Thành, 2026-12-21; pgTAP `07` |
| Tests prove no access to another or an expired course | Met | pgTAP `02`, `04` |
| Capacitor test builds succeed | Met | iOS on `36abf6a`, Android on `1bc75da` |
| Password resets write the audit log | Met | pgTAP `08`; Thành, 2026-12-21 |

F1 does not block: the number works when typed without spaces. This is the review's verdict; Thành's approval of this document is the human decision.

## Open questions

- Did Dũng ask for any change when reviewing the mockups? None was passed on.
- The final web address for learners (UX-OQ-4) is open. Changing it means every learner installs the app again.
