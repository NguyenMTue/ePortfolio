# e-Portfolio 2026 — Nguyễn Minh Tuệ (`ngminhtue.id.vn`)

> **Cuộc thi Thiết kế Hồ sơ Năng lực số e-Portfolio 2026** — Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng (UTE) & VNNIC  
> **Hình thức:** Bảng A – Cá nhân tự phát triển (có Backend & PostgreSQL)  
> **Chủ đề:** *“Dấu ấn UTE – Định danh số, kiến tạo năng lực”*

---

## 1. Giới thiệu

Hệ thống **e-Portfolio (`https://ngminhtue.id.vn`)** là hồ sơ năng lực số định danh chính chủ được xây dựng bằng Next.js 15, TypeScript, Prisma ORM và PostgreSQL 16. Toàn bộ nội dung công khai (**M1–M7**) đọc động 100% từ cơ sở dữ liệu, tích hợp **phân quyền 3 vai trò (`GUEST`, `ADMIN`, `VERIFIER`)** và **cơ chế chống làm giả minh chứng M5** bằng mã băm `SHA-256` kết hợp PostgreSQL Trigger.

- **Link Public (`.id.vn`):** `https://ngminhtue.id.vn` *(HTTPS, truy cập công khai không cần đăng nhập)*
- **Link Video thuyết minh (3–5 phút, MP4 ≥ 720p):** *(Sẽ cập nhật link YouTube Unlisted / Google Drive công khai trước khi gắn tag `v1.0-submit` ở Task 4.3)*
- **Ảnh chụp màn hình Dashboard:** *(Sẽ bổ sung ảnh chụp giao diện thực tế sau khi deploy Cloud ở Task 4.3)*

### Cấu trúc nội dung & phân quyền

| Thành phần | Mô tả | Quyền truy cập |
| :--- | :--- | :--- |
| **Dashboard công khai (`/`)** | Đọc động **M1** (Hồ sơ & tải CV PDF), **M2** (Timeline học vấn), **M3** (Radar 6 miền năng lực số Thông tư 02/2025/TT-BGDĐT), **M4** (Dự án *Vấn đề → Vai trò → Công cụ → Kết quả → Minh chứng*), **M5** (Chứng chỉ + huy hiệu xác thực + QR), **M6** (Hoạt động theo năm), **M7** (Blog kỹ thuật) | `GUEST` (Công khai, chỉ đọc) |
| **Đối chiếu QR công khai (`/verify/[id]`)** | Quét mã QR từng chứng chỉ để kiểm tra `content_sha256`, `verified_sha256` và lịch sử `verification_logs` | `GUEST` (Công khai, chỉ đọc) |
| **Bài viết chi tiết (`/blog/[slug]`)** | Trang đọc bài chia sẻ kỹ thuật Markdown an toàn | `GUEST` (Công khai, chỉ đọc) |
| **Cổng Quản trị (`/admin`)** | Thêm/Sửa/Xóa toàn bộ M1–M7, upload CV PDF/ảnh minh chứng, nút khôi phục dữ liệu demo | `ADMIN` (JWT `HttpOnly` cookie) |
| **Cổng Xác thực (`/verifier`)** | Hàng chờ đối chiếu link/tệp gốc M5 và duyệt `VERIFIED` / từ chối `REJECTED` (có kiểm tra chống TOCTOU) | `VERIFIER` (JWT `HttpOnly` cookie) |

---

## 2. Công nghệ sử dụng

| Lớp hệ thống | Công nghệ & Phiên bản chính |
| :--- | :--- |
| **Frontend** | Next.js `15.5` (App Router), React `19`, TypeScript `5.8`, Tailwind CSS `4.1` |
| **Backend & Validation** | Next.js Route Handlers & Server Components, Zod `3.24`, `qrcode` `1.5.4` (sinh QR SVG phía server) |
| **Cơ sở dữ liệu** | PostgreSQL `16`, Prisma ORM `6.19`, PostgreSQL Trigger PL/pgSQL (`prisma/triggers.sql`) |
| **Xác thực & Bảo mật** | `bcryptjs` (cost 12), JWT `HS256` ký bằng `jose` (`HttpOnly` cookie), Edge Middleware + Server Guard RBAC, `SHA-256` chống làm giả |
| **Lưu trữ tệp** | Đa driver: `local` (Docker volume `/app/uploads`) hoặc `cloudinary` (qua biến `STORAGE_DRIVER`), kiểm tra magic bytes PDF/PNG/JPG/WEBP |
| **Đóng gói & CI/CD** | Docker (`node:22-alpine` multi-stage standalone), Docker Compose (`postgres:16-alpine` + `app`), GitHub Actions CI (`prisma validate`, `typecheck`, `lint`, `build`) |

---

## 3. Sơ đồ kiến trúc & Sơ đồ CSDL (ERD 9 bảng)

### 3.1. Kiến trúc hệ thống & Luồng phân quyền

```mermaid
flowchart TD
    Guest["Khach cong khai (GUEST)"] --> Edge["Edge Middleware (src/middleware.ts)"]
    Admin["Quan tri vien (ADMIN)"] --> Edge
    Verifier["Nguoi xac thuc (VERIFIER)"] --> Edge

    Edge -->|"Cong khai (GET)"| PublicPages["Dashboard / · /verify/[id] · /blog/[slug] · /api/portfolio"]
    Edge -->|"/admin & /api/admin/* (role=ADMIN)"| AdminZone["Admin UI & CRUD APIs M1-M7 + Upload + Reset Demo"]
    Edge -->|"/verifier & /api/verifier/* (role=VERIFIER)"| VerifierZone["Verifier UI & Review API M5 (TOCTOU SHA-256 Check)"]

    PublicPages --> DB[("PostgreSQL 16 + Trigger trg_certificate_integrity")]
    AdminZone --> DB
    VerifierZone --> DB
    AdminZone --> Storage["Storage Driver (Local Volume / Cloudinary)"]
```

### 3.2. Cơ chế chống làm giả minh chứng (M5)

1. Khi `ADMIN` tạo hoặc chỉnh sửa chứng chỉ, server chuẩn hóa 6 trường kiểm duyệt (`title`, `issuer`, `issueDate`, `credentialCode`, `credentialUrl`, `evidenceFileSha256`), tính mã băm `content_sha256` và ép trạng thái về `PENDING`.
2. Khi `VERIFIER` bấm duyệt, API `POST /api/verifier/certificates/[id]/review` yêu cầu gửi kèm `expectedContentSha256`. Trong `prisma.$transaction`, server tính lại `SHA-256` từ DB; nếu nội dung đã bị thay đổi trước lúc duyệt (TOCTOU) thì trả `409 Conflict`; nếu khớp mới khóa `verified_sha256 = content_sha256` và chuyển `VERIFIED`.
3. Ở tầng CSDL, trigger `BEFORE INSERT OR UPDATE` (`trg_certificate_integrity` trong `prisma/triggers.sql`) chặn mọi thao tác gán `VERIFIED` thiếu `verified_sha256` khớp, đồng thời tự động đặt lại `VERIFIED → PENDING` và ghi nhật ký `EDITED_RESET_PENDING` vào `verification_logs` nếu bản ghi đã duyệt bị chỉnh sửa trực tiếp.

### 3.3. Sơ đồ Thực thể – Liên kết (ERD 9 bảng)

```mermaid
erDiagram
    users {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        enum role
        boolean is_active
    }
    profile {
        uuid id PK
        string full_name
        string headline
        string major
        string cohort
        string university
        string cv_pdf_url
        string contact_email
    }
    educations {
        uuid id PK
        string school
        string major
        string cohort
        string period_label
        string gpa
        int sort_order
        boolean is_published
    }
    skills {
        uuid id PK
        string name
        enum category
        enum digital_domain
        int proficiency
        string evidence_url
        boolean is_published
    }
    projects {
        uuid id PK
        string slug UK
        string title
        text problem
        string role
        string[] tools
        text result
        boolean featured
        boolean is_published
    }
    certificates {
        uuid id PK
        string title
        string issuer
        date issue_date
        string content_sha256
        string verified_sha256
        enum status
        uuid verified_by_id FK
        datetime verified_at
        boolean is_published
    }
    verification_logs {
        uuid id PK
        uuid certificate_id FK
        uuid actor_id FK
        enum action
        string previous_hash
        string new_hash
        datetime created_at
    }
    activities {
        uuid id PK
        string title
        string organization
        enum activity_type
        int year
        string period_label
        boolean is_published
    }
    posts {
        uuid id PK
        string slug UK
        string title
        text content_md
        string[] tags
        boolean is_published
        datetime published_at
    }

    users ||--o{ certificates : "duyet (verified_by_id)"
    users ||--o{ verification_logs : "thuc hien (actor_id)"
    certificates ||--o{ verification_logs : "lich su xac thuc"
```

---

## 4. Hướng dẫn chạy trên máy

### 4.1. Chạy nhanh bằng Docker Compose (khuyến nghị, không cần cài Node.js trên máy)

**Yêu cầu cài đặt:** Docker Engine & Docker Compose v2+.

1. **Sao chép file biến môi trường mẫu và điền giá trị cục bộ:**

```bash
cp .env.example .env
```

Mở `.env` và điền tối thiểu các biến sau (xem danh sách đầy đủ ở Mục 5):
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`
- `AUTH_JWT_SECRET` (chuỗi ngẫu nhiên tối thiểu 32 ký tự)
- `NEXT_PUBLIC_SITE_URL` (`http://localhost:3000`)
- `STORAGE_DRIVER` (`local`)
- `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_VERIFIER_EMAIL`, `SEED_VERIFIER_PASSWORD` *(tùy chọn nếu muốn tự tạo tài khoản đăng nhập test ngay khi khởi động)*

2. **Khởi chạy toàn bộ ứng dụng và PostgreSQL 16:**

```bash
docker compose up --build -d
```

Khi container `app` khởi động (`scripts/docker-entrypoint.sh`), hệ thống tự động:
- Đồng bộ lược đồ CSDL (`prisma db push` / `prisma migrate deploy`)
- Cài Trigger chống làm giả (`prisma/triggers.sql`)
- Chạy `prisma/seed.ts` ở chế độ idempotent (nạp dữ liệu mẫu thật từ CV cho M1–M7 nếu bảng đang trống, và tạo tài khoản `ADMIN` / `VERIFIER` nếu đã khai báo biến `SEED_*`)

3. **Địa chỉ truy cập sau khi chạy:**
- Public Dashboard: `http://localhost:3000`
- Tải CV PDF: `http://localhost:3000/cv/CV_NguyenMinhTue.pdf`
- API công khai: `http://localhost:3000/api/portfolio` và `http://localhost:3000/api/health`
- Đăng nhập Quản trị / Xác thực: `http://localhost:3000/login` (sau đó điều hướng tới `/admin` hoặc `/verifier`)

4. **Lệnh nạp / khôi phục dữ liệu mẫu từ Docker:**

```bash
# Nạp bổ sung dữ liệu mẫu (idempotent, không ghi đè dữ liệu đã có)
docker compose exec app npm run db:seed

# Khôi phục sạch 8 bảng nội dung M1–M7 về dữ liệu mẫu ban đầu (giữ nguyên bảng users)
docker compose exec app npm run db:reset-demo
```

> **Lưu ý bảo mật (Checklist K9):** Tài khoản test `ADMIN` và `VERIFIER` dành cho Ban Giám khảo được gửi riêng qua Google Form nộp bài Vòng 2, **không lưu trong mã nguồn hay README**.

### 4.2. Chạy phát triển trực tiếp bằng Node.js (không dùng Docker app)

**Yêu cầu:** Node.js 22+, PostgreSQL 16+.

```bash
npm ci
cp .env.example .env   # Điền DATABASE_URL trỏ tới PostgreSQL 16 và các biến cấu hình
npm run db:push
npm run db:trigger
npm run db:seed
npm run dev
```

---

## 5. Hồ sơ triển khai (Phụ lục 2)

| Hạng mục | Thông tin triển khai |
| :--- | :--- |
| **Nền tảng chạy ứng dụng** | Vercel Hobby (Free) gắn trực tiếp tên miền `https://ngminhtue.id.vn` (tự động cấp SSL/HTTPS); hỗ trợ tái lập độc lập bằng `Dockerfile` + `docker-compose.yml` (Checklist K11) |
| **Nền tảng cơ sở dữ liệu** | Neon Free Serverless PostgreSQL 16 (Cloud); `postgres:16-alpine` (khi chạy Docker Compose local) |
| **Hình thức triển khai** | Build trực tiếp từ GitHub repository trên Vercel (Next.js native serverless adapter) và đóng gói Docker multi-stage standalone (`output: "standalone"` khi không có biến `VERCEL`) |
| **Runtime, phiên bản chính** | Node.js `22`, Next.js `15.5`, React `19`, Prisma ORM `6.19`, PostgreSQL `16`, Cloudinary Free (`STORAGE_DRIVER=cloudinary` trên Cloud) |
| **Biến môi trường** *(chỉ tên biến, không ghi giá trị)* | `DATABASE_URL`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `APP_PORT`, `DB_PORT`, `AUTH_JWT_SECRET`, `NEXT_PUBLIC_SITE_URL`, `STORAGE_DRIVER`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_VERIFIER_EMAIL`, `SEED_VERIFIER_PASSWORD`, `DEMO_RESET_SECRET` |
| **Khởi tạo cơ sở dữ liệu** | Chạy 1 lần với Neon Direct URL: `npm run db:push` → `npm run db:trigger` → `npm run db:seed`; với Docker local tự động chạy qua `scripts/docker-entrypoint.sh` |
| **Giới hạn gói đang dùng** | Vercel Hobby Free: không sleep 15 phút (cold start serverless ~1–3s, đảm bảo **≤ 60 giây** theo K1), giới hạn request body upload 4.5 MB/lần (CV PDF hiện tại ~298 KB); Neon Free: 0.5 GB lưu trữ và auto-suspend sau 5 phút idle (khởi động lại ~1–2s); Cloudinary Free: 25 credits/tháng (đã bật *Allow delivery of PDF and ZIP files*) |
| **Khôi phục dữ liệu demo** | **Cách 1 (trên Web):** Đăng nhập `/admin` và bấm nút **“Khôi phục dữ liệu demo”** (xác nhận 2 bước, gọi `POST /api/admin/reset-demo`).<br>**Cách 2 (CLI / Docker):** Chạy `docker compose exec app npm run db:reset-demo` (hoặc `npm run db:reset-demo`). Cả 2 cách đều giữ nguyên tài khoản trong bảng `users`. |

---

## 6. Khai báo sử dụng AI & Mã nguồn ngoài

Toàn bộ phần việc có sự hỗ trợ của công cụ AI được ghi nhận minh bạch theo từng task tại file [`AI_USAGE_LOG.md`](./AI_USAGE_LOG.md).

### 6.1. Phần việc có hỗ trợ AI

| Công cụ AI | Phạm vi hỗ trợ | Phần sinh viên trực tiếp thực hiện & kiểm chứng |
| :--- | :--- | :--- |
| **Antigravity CLI** | Gợi ý cấu trúc Next.js 15 App Router, lược đồ Prisma 9 bảng, Trigger SQL chống làm giả M5, API CRUD M1–M7, giao diện `/admin` & `/verifier`, biểu đồ Radar SVG, `README.md` và cấu hình Docker/CI | Định hướng kiến trúc hệ thống, đăng ký tên miền `ngminhtue.id.vn`, cung cấp & kiểm duyệt 100% dữ liệu thật từ CV cá nhân, chạy kiểm thử `typecheck`/`lint`/`build`, kiểm thử E2E trên PostgreSQL 16 trắng và kiểm tra bảo mật K9/K13 |

### 6.2. Thư viện & mã nguồn ngoài sử dụng

| Thư viện | Mục đích | Giấy phép |
| :--- | :--- | :--- |
| `next`, `react`, `react-dom` | Framework Web Fullstack SSR & App Router | MIT |
| `prisma`, `@prisma/client` | ORM & quản lý lược đồ PostgreSQL | Apache-2.0 |
| `tailwindcss` | Hệ thống CSS tiện ích & Responsive mobile | MIT |
| `zod` | Kiểm tra tính hợp lệ dữ liệu đầu vào API | MIT |
| `bcryptjs` | Băm mật khẩu chuẩn bcrypt (cost 12) | MIT |
| `jose` | Ký & xác thực JWT `HS256` trên Edge/Node runtime | MIT |
| `qrcode` | Sinh ma trận QR SVG xác thực chứng chỉ M5 phía server | MIT |
