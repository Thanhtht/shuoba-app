# Operations

Everything here is a setting or a command that lives **outside the code**: in the Supabase dashboard, the Netlify dashboard, or a terminal run by the ShuoBa team. The database schema, policies and functions are rebuilt from the repo alone (`supabase db reset`); this file covers what the repo cannot hold. Never put a key or password in the repo, in a `VITE_*` variable (except the two public Supabase values below), or in chat.

Environments (arch spine, AD-16): a free **development** Supabase project (used by the Netlify preview sites and the end-to-end test) and, before the first real cohort, a **Pro production** project. Repeat every section below for each project.

## 1. Supabase dashboard-only settings

| Setting | Where | Value | Why |
|---|---|---|---|
| **Allow new users to sign up** | Authentication > Sign In / Providers (older dashboards: Authentication > Settings > User Signups) | **OFF** | BR-01: only admins create accounts, through the `admin-create-account` function. `supabase/config.toml` sets `enable_signup = false` for the local stack, but a hosted project keeps its own setting, so it must be switched off by hand. |
| Allow anonymous sign-ins | Same page | OFF | Same reason. |
| Confirm email | Same page | Leave as is | Accounts use an internal address (`<account_id>@login.shuoba.invalid`); nobody receives mail. |
| Site URL and redirect URLs | Authentication > URL Configuration | The production learner site URL; add the Netlify preview URLs to the development project | Needed by Supabase Auth for any redirect. |
| **Sessions: Time-box user sessions and Inactivity timeout** | Authentication > Sessions (Pro plan only; the free plan has no such settings) | **OFF / blank** | INV-1, E01-REQ-12: a learner stays signed in until log out, a newer login above the device limit, a password reset or a lock. The one-phone rule is kept by the database (`auth-login` ends the oldest sessions), never by these project-wide settings. |
| Spend cap and usage alert | Organization > Billing | Spend cap ON; usage alert at 200 GB video traffic a month | Arch spine "Spend caps". |
| **Video file size limit** (E02 story 2) | Storage > Settings > Global file size limit, **and** the `lesson-videos` bucket limit (set by a migration) | Free plan: **50 MB** (the migration already sets 50 MB on the bucket). Pro plan: raise the global limit to **200 MB**, then run `update storage.buckets set file_size_limit = 209715200 where id = 'lesson-videos';` in the SQL editor | BR-08, AD-34. The admin website and `start_video_upload()` read the limit from the bucket, so no code change is needed when the plan changes. The Vietnamese HandBrake guide (`apps/admin/public/huong-dan-handbrake.html`) names "50 MB": change the number there too. |

How to check BR-01 on a hosted project: sign-up must fail. With the project URL and anon key in your shell, `POST {url}/auth/v1/signup` with any email and password must answer an error such as "Signups not allowed", not a user.

## 2. Database: migrations

**Without installing anything:** on GitHub open Actions > "Deploy to development" > Run workflow. It applies the migrations and deploys the Edge Functions to the development project using the repository secrets `DEV_SUPABASE_PROJECT_REF`, `DEV_SUPABASE_ACCESS_TOKEN` and `DEV_SUPABASE_DB_PASSWORD`. Ticking "seed" also creates the first center and super_admin (needs `DEV_SUPABASE_SERVICE_ROLE_KEY`; the one-time password appears once in that job's log). The manual commands below do the same from a terminal.

Needs the Supabase CLI (3.6) and a database password from the dashboard.

```
supabase login
supabase link --project-ref <project-ref>
supabase db push --remote --yes          # applies supabase/migrations to the linked project
```

On a **local** stack (needs Docker): `supabase start`, then `supabase db reset` rebuilds the whole backend from the repo; `supabase test db` runs the pgTAP tests. GitHub Actions runs both on every pull request (job "Database tests").

## 3. Edge Functions: deploy and secrets

Functions: `auth-login`, `account-set-password`, `admin-create-account`, `admin-reset-password`, `admin-anonymize-account`. Their `verify_jwt` settings are in `supabase/config.toml` (`auth-login` is called before any token exists, so it is `false`).

```
supabase functions deploy auth-login
supabase functions deploy account-set-password
supabase functions deploy admin-create-account
supabase functions deploy admin-reset-password
supabase functions deploy admin-anonymize-account
# or all at once:
supabase functions deploy --yes
```

**Secrets:** these five functions need only `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`, which Supabase injects into every hosted function automatically. Nothing has to be set by hand. If a later function needs an extra secret, set it with `supabase secrets set NAME=value` or in the dashboard (Edge Functions > Secrets), never in the repo. The service role key never goes into an app, a `VITE_*` variable or a Netlify variable.

Check after deploy: Edge Functions > Logs shows JSON lines (`auth-login.succeeded`, ...) and never a password or token.

## 3b. Word audio: Google Text-to-Speech (E02 story 3)

The functions `tts-generate` (audio of vocabulary words) and `tts-voice-check` (listening test) call Google Cloud Text-to-Speech. Set these as Edge Function secrets (Supabase dashboard > Edge Functions > Secrets, or `supabase secrets set`), never in the repository (it is public):

| Secret | Value |
| --- | --- |
| `GOOGLE_TTS_API_KEY` | API key restricted to the Cloud Text-to-Speech API. Required. |
| `TTS_VOICE_NAME` | Optional. A Taiwan Mandarin Standard or WaveNet voice, default `cmn-TW-Standard-A`. Never a Neural2, Studio or Chirp voice (smaller free limit). |
| `TTS_MONTHLY_CHARACTER_LIMIT` | Optional. Our own hard limit of characters per calendar month for the whole project, default `200000` (AD-33). A bad value falls back to the default, never to "no limit". Raise it here when Thành decides. |
| `TTS_CONVERT_TO_TRADITIONAL` | Optional. `true` converts text to Traditional before the call (fallback if the voice misreads Simplified text). Learners still see Simplified. |

**Free limit and what happens at the limit:** Google gives 4 million characters a month for Standard and WaveNet voices, then charges 4 USD per million; a Google budget alert only sends an email. Our own counter (`tts_usage` table) refuses a request that would pass the limit above: words stay saved with audio "pending" and the admin website says why. The count restarts each calendar month (UTC). Repeat the secrets on the production project when it is created.

**Voice check (E02-REQ-52):** lesson page > Từ vựng > "Kiểm tra giọng đọc". A person who reads Chinese listens to 30 Simplified sample words and marks each right or wrong; "Sao chép kết quả" copies the result. If the voice misreads, try another voice in the list, then the Traditional conversion box; if both fail, stop and ask Thành.

## 4. Netlify (retired 2026-12-22, kept for reference; see 4b)

Each app is its own Netlify site (arch spine). Create both under the ShuoBa team, from the GitHub repository.

| Site | Config file path | Build (from `netlify.toml`) | Publish |
|---|---|---|---|
| `learner` | `apps/learner/netlify.toml` | `pnpm --filter learner build` | `apps/learner/dist` |
| `admin` | `apps/admin/netlify.toml` | `pnpm --filter admin build` | `apps/admin/dist` |

Site settings for both: leave **Base directory** empty (the build runs from the repository root so the pnpm workspace installs), set **Config file path** as in the table, and enable **Deploy Previews** for pull requests (setup "Test sites": every pull request gets a preview of each app).

**Environment variables** (Site configuration > Environment variables). Only these two, both public:

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL, `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | The project's **anon / public** key |

Set them with scope "Deploy Previews" and "Branch deploys" to the **development** project, and for the production context to the **production** project. Never add the service role key or any other secret here: anything named `VITE_*` is readable by every visitor.

`apps/*/.env.example` shows the same two names for local work (`cp .env.example .env.local`; `.env.local` is git-ignored).

The `netlify.toml` files were written without access to Netlify from the build container. On the first deploy, check that the build finds the workspace (if the install step fails, set the base directory to the repository root in the site settings) and that a deep link such as `/login` opens the app (single-page redirect).

## 4b. Cloudflare Pages (replaces Netlify, decided 2026-12-22)

Netlify's free plan gives 300 credits a month and each production deploy costs 15, so two sites last about 10 merges before Netlify pauses both. Cloudflare Pages (free: 500 builds a month, unlimited bandwidth) replaces it. `apps/*/public/_headers` carries the response headers; single-page fallback is automatic because the builds have no `404.html`.

Create **two Pages projects** (Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git), both from the GitHub repository:

| Project | Build command | Build output directory |
|---|---|---|
| `shuoba-app` (learner app) | `pnpm install --frozen-lockfile && pnpm --filter learner build` | `apps/learner/dist` |
| `shuoba-app-admin` | `pnpm install --frozen-lockfile && pnpm --filter admin build` | `apps/admin/dist` |

Leave **Root directory** empty (the build runs from the repository root). Production branch: `main`. Environment variables (Settings > Variables and Secrets), set for both Production and Preview: `NODE_VERSION` = `22`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (same rules as the Netlify table above; public values only).

**Live addresses (verified 2026-12-22):** learner app `https://shuoba-app.pages.dev`, admin website `https://shuoba-app-admin.pages.dev`. The learner project is named `shuoba-app`, not `shuoba-app-learner`.

After the first deploy, check that a deep link such as `/login` opens the app, and update every saved link (Zalo messages, the install guide, e2e `E2E_*_BASE_URL`).

## 5. Seed script and the first `super_admin`

There is no screen to create the first center or the first `super_admin` (arch-epic, migration step 7). The ShuoBa team runs a script once per project, from a terminal. It reads the service role key from the environment, writes it nowhere, and prints the one-time password once.

```
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SERVICE_ROLE_KEY=<service role key from the dashboard: Project Settings > API> \
pnpm --filter @shuoba/supabase seed -- \
  --center-name "ShuoBa" --full-name "Họ tên" --username ten.dang.nhap --phone 0912345678
```

- Run it on the development project first, then on production.
- Copy the printed one-time password at once; it is not shown again. The account starts with `must_set_password = true`.
- The `super_admin` signs in on the **admin website** with the username (or phone) and the one-time password, then creates teacher accounts (`admin` role) and learner accounts.
- At the first login the admin website asks for a personal password before anything else.

**From GitHub, without a terminal** (development project): add these repository secrets (Settings > Secrets and variables > Actions), then run Actions > "Deploy to development" with only "Create the first center and super_admin" ticked. Job logs may be public, so names, phone numbers and passwords go in secrets, never in the form.

| Secret | Value |
|---|---|
| `DEV_SUPABASE_SERVICE_ROLE_KEY` | The project's service role key |
| `SUPER_ADMIN_USERNAME` | Username of the `super_admin` |
| `SUPER_ADMIN_ONE_TIME_PASSWORD` | A temporary password you choose, 8 or more characters |
| `SUPER_ADMIN_FULL_NAME`, `SUPER_ADMIN_PHONE` | Seed only |

### A `super_admin` forgot the password

1. Set the secrets `SUPER_ADMIN_USERNAME` and `SUPER_ADMIN_ONE_TIME_PASSWORD` (a new temporary password).
2. Run Actions > "Deploy to development" with only "Reset the super_admin password" ticked.
3. Sign in on the admin website with the temporary password and set a personal one.
4. Delete the secret `SUPER_ADMIN_ONE_TIME_PASSWORD`.

The reset ends every session of the account and appears in the audit log. From a terminal, for any project: `SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... SUPER_ADMIN_USERNAME=... pnpm --filter @shuoba/supabase reset-super-admin` prints a new one-time password once. A locked account stays locked.

## 6. End-to-end test

The Playwright test follows the story's Verify path: a teacher creates a course, a Lớp and a learner; the learner logs in with the phone number and one-time password, sets a personal password and sees the course; a wrong password and a learner on the admin site are refused. It lives in `apps/learner/e2e` (full path) and `apps/admin/e2e` (admin login).

It needs a real Supabase project, so it **runs only when these variables are set and is skipped otherwise** (the skip message names them):

| Variable | Meaning |
|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | The **development** project (public values) |
| `E2E_ADMIN_USERNAME`, `E2E_ADMIN_PASSWORD` | An admin account of that project that already has its personal password (section 5) |
| `E2E_LEARNER_BASE_URL`, `E2E_ADMIN_BASE_URL` | Optional. Test deployed sites (for example Netlify previews) instead of starting local dev servers on ports 5173 and 5174 |

```
pnpm --filter learner exec playwright install chromium   # once per machine
pnpm --filter admin --filter learner exec playwright test
```

Use the development project only: each run leaves a course, a Lớp and a learner behind (nothing is ever hard-deleted, BR-13). In GitHub Actions the job "End-to-end test" reads the same values from repository secrets `E2E_SUPABASE_URL`, `E2E_SUPABASE_ANON_KEY`, `E2E_ADMIN_USERNAME` and `E2E_ADMIN_PASSWORD`; without them the job shows as "skipped" with a warning that the test did not run. Set the secrets in GitHub (Settings > Secrets and variables > Actions), never in the repo.

## 7. Manual check on the preview sites

1. As a teacher on the admin preview: create a course, a Lớp (with an end date), then a learner. Copy the one-time password from the dialog.
2. On a phone, open the learner preview and log in with the learner's phone number and the one-time password. Only the "Tạo mật khẩu của bạn" screen shows.
3. Set a personal password. The course list shows the course name, "Lớp ..." and "Học đến ...".

## Test builds and phone install (story 1.2)

**Phone install check (Thành):** send the learner site address to yourself on Zalo and tap it. In Zalo you see "Mở bằng trình duyệt để cài app" (S14). Open it in Chrome (Android) or Safari (iPhone) and the install guide (S11) shows before login. On Android tap "Cài ứng dụng" then "Cài đặt"; on iPhone use Chia sẻ → Thêm vào MH chính → Thêm. Open the ShuoBa icon from the home screen: it shows the login screen with no install guide. The guide is also reachable at `/install`. Once you tap "Bỏ qua, dùng trên trình duyệt", S11 stops showing on that browser; clear the site data to see it again.

**Capacitor test builds (AD-13):** GitHub Actions jobs "Capacitor Android test build" and "Capacitor iOS test build" generate the native projects (`cap add`), build them unsigned, open the app in an Android emulator and an iOS simulator, and attach a screenshot (artifacts `capacitor-android`, `capacitor-ios`; the Android one also holds the screen text and log). They need no Apple or Google account and no secrets. The native folders are not committed. To try locally you need Node 24, then in `apps/learner`: `pnpm build && pnpm exec cap add android && pnpm exec cap sync android` and open the `android` folder in Android Studio (iOS: the same with `ios` on a Mac with Xcode).

## Monthly password-reset count (OKR-6)

Run in the Supabase SQL editor. It counts distinct learners whose password a teacher reset, per calendar month:

```sql
select date_trunc('month', created_at) as month, count(distinct target_account_id) as learners_reset
from public.audit_log
where action = 'password_reset'
group by 1
order by 1 desc;
```
