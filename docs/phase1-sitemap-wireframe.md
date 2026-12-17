# Giai đoạn 1: Sitemap, Cấu trúc Hồ sơ & Wireframe 01 trang (Vòng 1)

## 1. Thông tin tổng quan dự án

* **Tên sản phẩm:** e-Portfolio — Nguyễn Minh Tuệ (`ngminhtue.id.vn`)
* **Đơn vị & Cuộc thi:** Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng (Khoa Công nghệ số) — Cuộc thi Thiết kế Hồ sơ Năng lực số e-Portfolio 2026
* **Chủ đề:** *“Dấu ấn UTE – Định danh số, kiến tạo năng lực”*
* **Bảng dự thi:** **Bảng A – Tự phát triển (Cá nhân, có Cơ sở dữ liệu)**
* **Tên miền chính chủ:** `https://ngminhtue.id.vn` (đã đăng ký tên miền quốc gia `.id.vn`, xác thực eKYC, tự động cấp SSL/HTTPS trên Vercel)
* **Tech Stack (Phương án A đã chốt):**
  * **Frontend + Backend:** Next.js (App Router, TypeScript, Server Components, API Routes / Server Actions)
  * **Cơ sở dữ liệu & ORM:** Prisma ORM + PostgreSQL (`postgres:16-alpine` trong Docker local / Neon Free trên Cloud)
  * **Xác thực & Bảo mật:** Auth tự cài (`bcryptjs` băm mật khẩu + JWT `HttpOnly` cookie qua `jose`), phân quyền 3 vai trò (`GUEST` / `ADMIN` / `VERIFIER`), chống làm giả minh chứng bằng `SHA-256` + PostgreSQL Trigger
  * **Lưu trữ file:** Cloudinary (Cloud) + cơ chế tự động fallback sang Docker volume local (`/uploads`) khi chạy local
  * **Đóng gói & Triển khai:** Vercel Free (Production `.id.vn`), `Dockerfile` + `docker-compose.yml` (tái lập 1 lệnh), GHCR & GitHub Actions CI

---

## 2. Sơ đồ Sitemap & Luồng phân quyền (`https://ngminhtue.id.vn`)

```mermaid
flowchart TD
    Root["https://ngminhtue.id.vn (Trang chủ / Public Dashboard)"]
    
    subgraph Public["GUEST (Khách xem công khai - Không cần đăng nhập)"]
        Root --> M1["M1: Giới thiệu & Định danh + Nút tải CV PDF"]
        Root --> M2["M2: Học vấn (Dòng thời gian)"]
        Root --> M3["M3: Kỹ năng & 6 Miền Năng lực số (TT 02/2025)"]
        Root --> M4["M4: Dự án & Sản phẩm (Tối thiểu 02 dự án)"]
        Root --> M5["M5: Thành tích & Chứng chỉ (Huy hiệu & QR)"]
        Root --> M6["M6: Hoạt động & Kinh nghiệm theo năm"]
        Root --> M7["M7: Blog & Nhật ký phát triển"]
        
        M4 --> ProjDetail["/projects/[slug] (Chi tiết dự án & minh chứng)"]
        M7 --> BlogDetail["/blog/[slug] (Chi tiết bài viết Markdown)"]
        M5 --> VerifyPub["/verify/[id] (Đối chiếu công khai SHA-256 & QR)"]
    end

    Login["/login (Đăng nhập chung bằng Email + Mật khẩu bcryptjs)"]
    Root --> Login

    subgraph Protected["Khu vực Quản trị & Xác thực (JWT HttpOnly Cookie)"]
        Login -->|"Role: ADMIN"| Admin["/admin (Quản trị nội dung)"]
        Admin --> AdminCRUD["CRUD động M1-M7 (Tự động reset M5 về PENDING nếu sửa)"]
        Admin --> AdminUpload["Upload CV PDF & Ảnh (/api/upload)"]
        Admin --> AdminReset["Khôi phục dữ liệu demo sạch (Giữ bảng users)"]

        Login -->|"Role: VERIFIER"| Verifier["/verifier (Người xác thực độc lập)"]
        Verifier --> VerifierQueue["Xem hàng chờ chứng chỉ PENDING & đối chiếu link/file gốc"]
        VerifierQueue --> VerifierApprove["Duyệt VERIFIED (Khóa verified_sha256) hoặc REJECTED"]
    end

    subgraph SystemAPI["API Hệ thống & Lưu trữ"]
        Health["/api/health (Kiểm tra kết nối DB & Docker Healthcheck)"]
        AuthAPI["/api/auth/* (login / logout / me)"]
        UploadAPI["/api/upload & /api/uploads/[...path]"]
    end
```

---

## 3. Bảng ánh xạ Dashboard & Các mục M1–M7 (Theo `THETESTRULE.md` Mục 4)

| Mã | Mục | Nội dung hiển thị trên Dashboard | Bảng CSDL PostgreSQL | Tiêu chí liên quan |
| :---: | :--- | :--- | :--- | :--- |
| **M1** | **Giới thiệu & Định danh** | Ảnh đại diện, họ tên (`Nguyễn Minh Tuệ`), ngành/khóa, tóm tắt bản thân, mục tiêu nghề nghiệp, các kênh liên hệ (Email, GitHub, LinkedIn, `ngminhtue.id.vn`), **nút tải CV dạng file PDF**. *(Tuyệt đối không hiển thị số CCCD, địa chỉ nhà chi tiết).* | `profile` | `K4`, `K13`, Mục 4 |
| **M2** | **Học vấn** | Dòng thời gian (Timeline) quá trình học tập tại Trường ĐH Sư phạm Kỹ thuật – ĐHĐN: ngành học, khóa học, học phần & đồ án tiêu biểu. | `educations` | `K4`, Mục 4 |
| **M3** | **Kỹ năng & Năng lực số** | Kỹ năng chuyên môn, kỹ năng mềm, ngoại ngữ, công cụ số; biểu đồ Radar 6 miền năng lực số tham chiếu **Thông tư 02/2025/TT-BGDĐT** kèm link minh chứng đối chiếu. | `skills` | `K4`, Mục 4 |
| **M4** | **Dự án & Sản phẩm** | Tối thiểu 02 dự án trình bày theo cấu trúc chuẩn: *Vấn đề → Vai trò → Công cụ → Kết quả → Minh chứng (Demo / Repo / Ảnh)*, có trang chi tiết `/projects/[slug]`. | `projects` | `K4`, Mục 4 |
| **M5** | **Thành tích & Chứng chỉ** | Danh sách chứng chỉ/giải thưởng kèm huy hiệu **“Đã xác thực”** (chỉ hiện khi `VERIFIED` và khớp mã băm), mã QR trỏ về `/verify/[id]` và link đối chiếu tới nguồn gốc. | `certificates`, `verification_logs` | `K4`, Mục 5.1, `9.1.1` |
| **M6** | **Hoạt động & Kinh nghiệm** | Danh sách theo từng năm: Thực tập, việc làm thêm, Câu lạc bộ, Tình nguyện, hoạt động Đoàn – Hội. | `activities` | `K4`, Mục 4 |
| **M7** | **Blog / Nhật ký phát triển** *(Khuyến khích)* | Danh sách các bài viết mới nhất chia sẻ kiến thức lập trình, trải nghiệm học tập và nhật ký xây dựng e-Portfolio tại `/blog/[slug]`. | `posts` | Mục 4, `9.1.4` |

---

## 4. Tóm tắt cơ chế kỹ thuật lõi (Phục vụ Vòng 2 & Phản biện Vòng 3)

1. **Phân quyền 3 vai trò (RBAC) & Bảo mật mật khẩu:**
   * Mật khẩu tài khoản (`ADMIN`, `VERIFIER`) được băm bằng **`bcryptjs`** (cost factor 12), không bao giờ lưu plain-text hay đưa mật khẩu test lên Git (`K9`).
   * Phiên đăng nhập sử dụng **JWT lưu trong cookie `HttpOnly`** (ký qua thư viện `jose`), được kiểm tra ở cả **Next.js Middleware** lẫn **Server Actions / API Guards**:
     * `GUEST`: Chỉ đọc (`GET`) dữ liệu công khai (`is_published = true`), tải CV PDF và kiểm tra trang `/verify/[id]`.
     * `ADMIN`: Toàn quyền CRUD nội dung M1–M7, upload file và reset dữ liệu demo; **bị chặn tự đặt trạng thái chứng chỉ thành `VERIFIED`**.
     * `VERIFIER`: Độc lập duyệt minh chứng từ `PENDING` sang `VERIFIED` hoặc `REJECTED` kèm ghi chú đối chiếu; **bị chặn sửa nội dung M1–M7**.
2. **Cơ chế chống làm giả minh chứng M5 (`SHA-256` + PostgreSQL Trigger):**
   * Khi Admin thêm/cập nhật chứng chỉ, Server chuẩn hóa các trường thông tin bất biến và tính mã băm **`content_sha256` (`SHA-256`)**, mặc định gán trạng thái `PENDING` và lưu lịch sử `verification_logs`.
   * Khi Verifier kiểm tra link/file gốc và bấm duyệt (`VERIFIED`), hệ thống khóa `verified_sha256 = content_sha256`, lưu `verified_by_id` và `verified_at`.
   * **PostgreSQL Trigger (`BEFORE UPDATE` trên bảng `certificates`)**: Nếu thông tin chứng chỉ hoặc mã `content_sha256` bị chỉnh sửa sau khi đã duyệt, Database tự động **reset trạng thái về `PENDING`**, xóa thông tin đã duyệt cũ và ghi log kiểm toán `EDITED_RESET_PENDING` — đảm bảo không thể chỉnh sửa nội dung sau lưng người xác thực.
3. **Cơ chế tái lập 1 lệnh (Checklist `K11`):**
   * Cung cấp `Dockerfile` (multi-stage Next.js standalone) và `docker-compose.yml` khởi chạy đồng thời ứng dụng Web + `postgres:16-alpine` + volume lưu file `/uploads`.
   * Chạy `docker compose up` trên máy sạch tự động thực hiện Prisma Migration, cài PostgreSQL Trigger và Seed dữ liệu mẫu mà không cần kết nối tài khoản Cloud bên ngoài.

---

## 5. Thiết kế Giao diện Split-Screen & File nộp Vòng 1 (Checklist `K3`)

* **Phong cách tham chiếu:** Split-Screen 2 cột lấy cảm hứng từ `brittanychiang.com/#projects`:
  * **Cột trái cố định (`Sticky Sidebar` ~42% desktop):** Định danh số **M1** (Ảnh, Họ tên, Vai trò, nút **Tải CV PDF**), menu điều hướng **Scroll-Spy** vạch ngang active theo vị trí cuộn tới đủ **M1–M7**, kênh liên hệ an toàn (ẩn CCCD/SĐT/địa chỉ nhà theo `K13`) và sơ đồ phân quyền 3 vai trò (`GUEST`, `ADMIN`, `VERIFIER`). Trên mobile (`375px–430px`), cột này tự gộp lên đầu trang theo chuẩn `K5`.
  * **Cột phải cuộn nội dung (~58% desktop):** Trình bày **M1** (Giới thiệu & Mục tiêu), **M2 & M6** (Học vấn & Hoạt động dạng timeline 2 cột *Experience*), **M3** (Radar 6 miền năng lực số Thông tư 02/2025/TT-BGDĐT), **M4** (03 dự án thật dạng thẻ ngang `#projects` kèm *Vấn đề → Kết quả* và pill công nghệ màu teal), **M5** (Chứng chỉ xác thực `SHA-256` + mã QR) và **M7** (Blog kỹ thuật).
  * **Bảng màu:** Nền Deep Navy (`#0f172a`) kết hợp điểm nhấn Teal (`#5eead4` / `#2dd4bf`), đồng thời hỗ trợ chế độ **Nền sáng (`?theme=light`)** để in giấy đen trắng rõ nét.
* **Bộ file phác thảo Vòng 1 sẵn sàng nộp Form:**
  * Mã nguồn HTML tương tác: [`docs/wireframe-vong1.html`](./wireframe-vong1.html)
  * Bản PDF 01 trang A4 (Dark Navy/Teal): [`docs/PhacThao_Wireframe_Vong1_ngminhtue.pdf`](./PhacThao_Wireframe_Vong1_ngminhtue.pdf)
  * Bản PDF 01 trang A4 (Light Print): [`docs/PhacThao_Wireframe_Vong1_ngminhtue_LightPrint.pdf`](./PhacThao_Wireframe_Vong1_ngminhtue_LightPrint.pdf)

---

## 6. Checklist chuẩn bị dữ liệu thật của sinh viên (Checklist `K4`, `K13`)

> **Lưu ý an toàn thông tin (`K13`):** Tuyệt đối không đưa số CCCD, địa chỉ nhà chi tiết hay tài liệu chứa thông tin cá nhân nhạy cảm lên website hoặc Git repo.

- [ ] **M1 – Cá nhân & CV:** Ảnh chân dung rõ nét; CV định dạng **PDF** (đã lược bỏ CCCD, địa chỉ nhà chi tiết); đoạn giới thiệu ngắn (3–4 câu), mục tiêu nghề nghiệp (thực tập / vị trí mong muốn), link GitHub, LinkedIn, Email liên hệ.
- [ ] **M2 – Học vấn:** Tên trường, chuyên ngành, khóa học, thời gian đào tạo, danh sách 3–5 học phần/đồ án môn học tiêu biểu.
- [ ] **M3 – 6 Miền Năng lực số (TT 02/2025/TT-BGDĐT):** Tự đánh giá mức độ (1–100) và chuẩn bị ít nhất 1 link/minh chứng cho mỗi miền:
  1. Khai thác dữ liệu và thông tin
  2. Giao tiếp và hợp tác trong môi trường số
  3. Sáng tạo nội dung số
  4. An toàn số
  5. Giải quyết vấn đề
  6. Ứng dụng trí tuệ nhân tạo (AI)
- [ ] **M4 – Dự án (Tối thiểu 02 dự án thật):** Với mỗi dự án, ghi đủ: *Tên dự án, Vấn đề giải quyết, Vai trò cá nhân, Công cụ/Công nghệ sử dụng, Kết quả đạt được, Link Repo/Demo và Ảnh chụp giao diện*.
- [ ] **M5 – Thành tích & Chứng chỉ:** Ảnh/PDF bản scan chứng chỉ hoặc giấy khen, mã tra cứu, ngày cấp, đơn vị cấp và link xác minh gốc.
- [ ] **M6 – Hoạt động & Kinh nghiệm:** Liệt kê theo từng năm (thực tập, làm thêm, CLB, tình nguyện, hoạt động Đoàn – Hội tại UTE).
- [ ] **M7 – Blog (Khuyến khích):** Chuẩn bị 1–2 bài viết ngắn chia sẻ quá trình học tập hoặc kinh nghiệm kỹ thuật khi xây dựng e-Portfolio.
