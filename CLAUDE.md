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
