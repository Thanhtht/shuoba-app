# Hướng dẫn cho Claude trong repo này

## Ngôn ngữ (bắt buộc)
- **Giao tiếp với chủ dự án (Thành): luôn bằng tiếng Việt**, dễ hiểu, hạn chế thuật ngữ kỹ thuật (Thành không phải lập trình viên).
- **Mọi tài liệu viết ra đều bằng tiếng Anh (English)**: tài liệu BMAD trong `_bmad-output/` (product brief, PRD, architecture, UX, epics, stories…), README, comment trong code, commit message.
- Khi các agent/skill BMAD hỏi hoặc trò chuyện thì nói tiếng Việt, nhưng nội dung ghi vào tài liệu thì viết tiếng Anh.

## BMAD
- Dự án dùng BMAD Method v7 (đã cài trong `.claude/skills/` và `_bmad/`). Gõ `/bmad` hoặc nói "bmad, bước tiếp theo là gì?" để được hướng dẫn.
- Tài liệu lập kế hoạch của BMAD được lưu trong thư mục `_bmad-output/`.
- Cập nhật BMAD: nói "bmad update" hoặc chạy `npx bmad-method update`.
- When creating BMAD documents with Thành, always use coaching in step-by-step mode: one section at a time, with critique and plain-language options, and confirm each section before moving on.

## Client input
- Every file received from the client (BRD, logo, wireframes, feedback, etc.) is stored **unchanged** in `docs/client-input/`. Add a Markdown conversion next to any .docx/.pdf so agents can read it, and list each file in `docs/client-input/README.md`.
- BMAD planning documents in `_bmad-output/` cite these files instead of copying them.

## Review and merge
- Thành reviews the **content** only (what a change does or what a document says), not the GitHub mechanics.
- Once Thành has approved the content of a change, Claude merges the pull request into `main` without asking a second time. Changes whose content Thành has not seen or approved still need their approval first.

- Before opening a pull request for a story, check the build against every decision in the epic's Notes, not only against the requirement list.
- Before asking Thành to test, deploy the backend part to the development project first (`deploy-dev.yml`).
- Before reporting an epic as finished, walk its whole flow as a real user in a real browser on a test build, with changes made on several screens or tabs in one visit. Tests of single screens are not enough.
- Report a check that was skipped as "not run", never as passed.

## Design system (binding)
- Every screen, designed or coded, follows the approved design system: `DESIGN.md`, `EXPERIENCE.md` and the mockups in `_bmad-output/initiative-shuoba-v1/ux-system-shuoba-v1/`. It is based on the templates Thành chose. Thành should not have to check for visual drift.
- A screen without its own mockup uses the same shell, components and tokens as the approved mockups. Reuse the shared components; do not invent a new style.
- Before showing Thành a pull request that changes the interface, take a screenshot of each changed page and compare it with its mockup (or the closest one) yourself. Fix the differences. Show Thành only the final design (no side-by-side comparison pictures, Thành 2026-12-22). If a difference stays on purpose, write one line about it in the pull request.
- If the design system does not cover something, or a requirement conflicts with it, ask Thành before building.

## Hosting and free-plan limits
- Both apps run on Cloudflare Pages (free plan: 500 builds per month for the whole account, unlimited bandwidth). Netlify was retired on 2026-12-22 after its credits ran out and both sites were paused.
- Pull request previews are off (since 2026-12-22): a push to a pull request costs no build. Each merge to `main` builds BOTH projects (learner and admin), so it costs 2 builds. Batch small changes into fewer merges.
- Before choosing or adding any paid or metered service, write its free limit and what happens when it runs out into the architecture document, and tell Thành in plain words.
- When a thread opens a pull request, say how many builds it is likely to use if the month is busy; count the rows in the Deployments tab of both Cloudflare projects for the current month (the dashboard "Usage" panel only counts Workers requests, not builds); if there are more than 300, warn Thành.
- Production deploy of Supabase (database and functions) is a manual GitHub workflow (`deploy-dev.yml`), not part of hosting builds.
- GitHub Actions: the repository is public (since 2026-12-22), so Actions minutes are free. The Capacitor Android and iOS test builds do not run on pull requests; they run on pushes to `main` or by hand (Actions > CI > Run workflow).
