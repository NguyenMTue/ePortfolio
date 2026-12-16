# Nhật ký sử dụng AI & Mã nguồn ngoài (`AI_USAGE_LOG.md`)

Tài liệu này ghi lại minh bạch toàn bộ các hạng mục có sự hỗ trợ của công cụ AI trong quá trình xây dựng dự án **e-Portfolio 2026 (Bảng A – `https://ngminhtue.id.vn`)**, phục vụ cho **Cam kết dự thi (Checklist K7)** và **Mục 6 trong `README.md` (Phụ lục 2)**.

| Ngày | Hạng mục / Task | Công cụ AI | Phạm vi hỗ trợ | Mức độ chỉnh sửa & kiểm chứng của sinh viên |
| :--- | :--- | :--- | :--- | :--- |
| 16/12/2026 | Task 1.1: Khởi tạo Git, `.gitignore`, `.env.example`, Sitemap & Wireframe 01 trang Vòng 1 (`ngminhtue.id.vn`) | Antigravity CLI | Đề xuất cấu trúc Sitemap/Wireframe và tạo file cấu hình ban đầu | Sinh viên duyệt phương án kỹ thuật (Phương án A), tên miền `ngminhtue.id.vn` và kiểm tra bố cục xuất PDF nộp Vòng 1 |
| 16/12/2026 | Task 1.2: Dựng khung Next.js 15 + TypeScript + Tailwind CSS, Prisma Schema (9 bảng), PostgreSQL Trigger chống làm giả M5, `/api/health`, `Dockerfile`/`docker-compose.yml` & GitHub Actions CI | Antigravity CLI | Tạo cấu hình dự án, lược đồ CSDL 9 bảng, Trigger SQL chống sửa chứng chỉ đã duyệt và cấu hình Docker/CI | Sinh viên kiểm tra mã nguồn, chạy xác thực Prisma/Lint/Typecheck/Build và smoke test cổng `/api/health` |
| 16/12/2026 | Cập nhật dữ liệu thật từ CV vào `docs/wireframe-vong1.html` và `src/app/page.tsx` | Antigravity CLI | Trích xuất dữ liệu học vấn, kỹ năng và 03 dự án thật từ CV (ẩn SĐT/CCCD) đưa vào Wireframe Vòng 1 & Dashboard | Sinh viên cung cấp CV gốc và rà soát độ chính xác thông tin cá nhân, link GitHub |
| 16/12/2026 | Task 2.1 (nhánh `feat/phase2-auth-seed`): Auth `bcryptjs` + JWT `HttpOnly` cookie, RBAC Middleware (`/admin`, `/verifier`), `/login` & `prisma/seed.ts` nạp dữ liệu thật từ CV | Antigravity CLI | Thiết kế phân quyền 2 lớp (Edge Middleware + Server Guard), helper `SHA-256` M5 và script seed idempotent theo chuẩn K9 | Sinh viên kiểm tra mã nguồn, chạy `typecheck`/`lint`/`build` và kiểm thử bảo mật cookie/redirect |
