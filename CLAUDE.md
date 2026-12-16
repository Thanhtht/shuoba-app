# Hướng dẫn cho Claude trong repo này

## Ngôn ngữ (bắt buộc)
- **Giao tiếp với chủ dự án (Thành): luôn bằng tiếng Việt**, dễ hiểu, hạn chế thuật ngữ kỹ thuật (Thành không phải lập trình viên).
- **Mọi tài liệu viết ra đều bằng tiếng Anh (English)**: tài liệu BMAD trong `_bmad-output/` (product brief, PRD, architecture, UX, epics, stories…), README, comment trong code, commit message.
- Khi các agent/skill BMAD hỏi hoặc trò chuyện thì nói tiếng Việt, nhưng nội dung ghi vào tài liệu thì viết tiếng Anh.

## BMAD
- Dự án dùng BMAD Method v7 (đã cài trong `.claude/skills/` và `_bmad/`). Gõ `/bmad` hoặc nói "bmad, bước tiếp theo là gì?" để được hướng dẫn.
- Tài liệu lập kế hoạch của BMAD được lưu trong thư mục `_bmad-output/`.
- Cập nhật BMAD: nói "bmad update" hoặc chạy `npx bmad-method update`.
