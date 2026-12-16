# Client input (source material)

Original material received from the client. These files are **source input** for the BMAD planning steps (PRD, UX, architecture). Keep them unchanged; planning documents in `_bmad-output/` should cite them instead of copying them.

| File | What it is |
|---|---|
| [shuoba-brd-v1.docx](shuoba-brd-v1.docx) | Business Requirements Document v1 (Vietnamese), dated 2026-12-15. Original file as received. |
| [shuoba-brd-v1.md](shuoba-brd-v1.md) | Markdown conversion of the BRD above, for easier reading by people and AI agents. Content unchanged (still Vietnamese). |
| [shuoba-brd-v1-process-flow.png](shuoba-brd-v1-process-flow.png) | Process-flow diagram embedded in the BRD (registration to lesson completion, 2 roles). |
| [shuoba-logo.png](shuoba-logo.png) | App logo: red circle with yellow ring, white "说" character, "Shuoba" wordmark. |

## BRD at a glance (English summary)

- **Product:** ShuoBa (说吧), a mobile web app (PWA) that helps Vietnamese factory workers learn workplace Chinese through lecture videos, situation videos, vocabulary cards and end-of-lesson quizzes.
- **Roles:** Learner (account created by the center only) and Admin (center owner/teacher). No self sign-up.
- **v1 scope:** 22 functions (19 mandatory): 11 learner functions (HV-01..HV-11) and 11 admin functions (QT-01..QT-11); 14 business rules (BR-01..BR-14); 18 screens (S01..S11, A01..A07).
- **Key rules:** forced password change on first login; sequential lesson unlocking; a lesson counts as done at >= 80% quiz score; videos in private storage with 3-hour signed links; all rules enforced server-side.
- **Platform/stack named in the BRD:** PWA for Chrome (Android 9+) and Safari (iOS 16+), Supabase (free tier first, Pro later), Netlify free domain.
- **Out of scope for v1:** self sign-up and payment, offline video, push notifications, speaking practice/chat, native store apps.
