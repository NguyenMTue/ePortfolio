# Hướng dẫn Triển khai Cloud: Vercel + Neon PostgreSQL 16 + Cloudinary + `ngminhtue.id.vn`

Tài liệu này hướng dẫn từng bước đưa **e-Portfolio 2026 (Bảng A)** lên hạ tầng Cloud công khai đạt **Checklist K1, K2, K4, K9, K10, K13**, đồng thời vẫn giữ nguyên khả năng dựng lại 1 lệnh bằng Docker (`K11`).

> **Nguyên tắc bảo mật (Checklist K9):** Tuyệt đối **không** ghi mật khẩu, `DATABASE_URL` thật, `AUTH_JWT_SECRET` hay API secret vào `.env.example`, `README.md` hoặc bất kỳ file nào commit lên Git. Các lệnh dưới đây chỉ dùng biến môi trường tạm trong phiên terminal hoặc điền trực tiếp trên dashboard Cloud.

---

## Bước 1 — Tạo cơ sở dữ liệu Neon Free (PostgreSQL 16)

1. Đăng nhập [Neon Console](https://console.neon.tech) → chọn **Create Project**:
   - **Postgres version:** `16`
   - **Cloud & Region:** AWS **Asia Pacific (Singapore) — `ap-southeast-1`** (độ trễ thấp về Việt Nam và Vercel Edge/Serverless `sin1`).
2. Vào **Connection Details**, lấy đủ **2 chuỗi kết nối**:
   - **Direct connection** *(không có `-pooler` trong hostname)*: dùng **1 lần** từ máy local để đẩy schema, Trigger PL/pgSQL và Seed dữ liệu thật.
   - **Pooled connection** *(có `-pooler` trong hostname, `?sslmode=require`)*: dùng cho biến `DATABASE_URL` trên **Vercel** để tối ưu kết nối Serverless.
3. Trong PowerShell tại thư mục gốc dự án (chỉ lưu trong phiên hiện tại, không tạo file `.env` commit nhầm):

```powershell
# Thay bằng Neon DIRECT URL và thông tin tài khoản Admin/Verifier riêng cho cuộc thi
$env:DATABASE_URL = "<NEON_DIRECT_CONNECTION_STRING>"
$env:SEED_ADMIN_EMAIL = "<ADMIN_EMAIL_CHO_CUOC_THI>"
$env:SEED_ADMIN_PASSWORD = "<MAT_KHAU_ADMIN_MANH>"
$env:SEED_VERIFIER_EMAIL = "<VERIFIER_EMAIL_CHO_CUOC_THI>"
$env:SEED_VERIFIER_PASSWORD = "<MAT_KHAU_VERIFIER_MANH>"

npm run db:push
npm run db:trigger
npm run db:seed
```

4. Kiểm tra tất cả 3 lệnh trên đều thoát `0` (tạo đủ 9 bảng, cài trigger `trg_certificate_integrity`, nạp M1–M7 và 2 tài khoản `ADMIN` / `VERIFIER`).

---

## Bước 2 — Cấu hình Cloudinary Free (Lưu CV PDF & ảnh minh chứng)

1. Đăng nhập [Cloudinary Console](https://console.cloudinary.com) → vào **Dashboard** lấy 3 giá trị:
   - `Cloud Name`
   - `API Key`
   - `API Secret`
2. **Bắt buộc bật delivery file PDF:** Vào **Settings (bánh răng) → Security**, tích bật mục **“Allow delivery of PDF and ZIP files”** rồi bấm **Save**.
   *(Nếu bỏ qua bước này, các file CV PDF hoặc chứng chỉ PDF Admin upload lên Cloudinary sẽ bị trả về HTTP 401/403 khi mở trên trình duyệt công khai.)*

---

## Bước 3 — Sinh khóa bí mật & Chuẩn bị tài khoản test cho BGK (Checklist K9)

1. Sinh chuỗi `AUTH_JWT_SECRET` ngẫu nhiên 64 ký tự hex ngay trong PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

2. Ghi chú lại cặp tài khoản `ADMIN` và `VERIFIER` vừa seed ở Bước 1 vào ghi chú riêng ngoài repo để **điền vào Google Form nộp bài Vòng 2** (tuyệt đối không ghi lên GitHub).

---

## Bước 4 — Triển khai ứng dụng lên Vercel (Hobby Free)

1. Đảm bảo code mới nhất đã được push lên GitHub (`https://github.com/NguyenMTue/ePortfolio`).
2. Vào [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** (`NguyenMTue/ePortfolio`):
   - **Framework Preset:** `Next.js` (tự nhận diện)
   - **Build Command:** giữ mặc định (`npm run build` hoặc `prisma generate && next build`)
   - **Install Command:** `npm ci`
3. Trong mục **Environment Variables** (chọn **Production** và **Preview** nếu cần), khai báo đầy đủ các biến sau:

| Tên biến | Giá trị cấu hình |
| :--- | :--- |
| `DATABASE_URL` | Chuỗi **Neon Pooled Connection** (`-pooler...sslmode=require`) |
| `AUTH_JWT_SECRET` | Chuỗi ngẫu nhiên >= 32 ký tự sinh ở Bước 3 |
| `NEXT_PUBLIC_SITE_URL` | `https://ngminhtue.id.vn` |
| `STORAGE_DRIVER` | `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | Tên Cloud của bạn |
| `CLOUDINARY_API_KEY` | API Key Cloudinary |
| `CLOUDINARY_API_SECRET` | API Secret Cloudinary |

4. Bấm **Deploy** và đợi build hoàn tất.
5. Mở thử `https://<ten-vercel>.vercel.app/api/health` → phải trả về `{"status":"ok","database":"connected",...}` và trang chủ hiển thị đủ dữ liệu thật M1–M7.

---

## Bước 5 — Gắn tên miền chính chủ `ngminhtue.id.vn` & HTTPS (Checklist K2)

1. Trong Vercel Project → **Settings → Domains** → nhập `ngminhtue.id.vn` → bấm **Add**.
   *(Khuyến nghị chọn cấu hình chính là `ngminhtue.id.vn`, nếu thêm `www.ngminhtue.id.vn` thì bật Redirect về `ngminhtue.id.vn`).*
2. Đăng nhập trang quản lý DNS của nhà đăng ký tên miền `.id.vn` (iNET / Tenten / Mắt Bão...) và trỏ bản ghi đúng theo giá trị Vercel hiển thị (thường là):
   - Bản ghi **`A`**: Host `@` → Giá trị `76.76.21.21` (hoặc IP Vercel chỉ định)
   - Bản ghi **`CNAME`** *(nếu dùng `www`)*: Host `www` → Giá trị `cname.vercel-dns.com`
3. Chờ 5–30 phút để DNS phân giải và Vercel tự động cấp chứng chỉ SSL/HTTPS (Let's Encrypt).
4. Kiểm tra trên trình duyệt ẩn danh: `https://ngminhtue.id.vn` có biểu tượng **ổ khóa HTTPS hợp lệ** (Checklist **K2**).

---

## Bước 6 — Nghiệm thu tự động (K1, K2, K4, K10, K13)

1. Chạy script nghiệm thu công khai (chỉ đọc, không chứa mật khẩu):

```powershell
.\scripts\verify-live.ps1 -BaseUrl "https://ngminhtue.id.vn"
```

Script sẽ tự động đo **3 lần truy cập liên tiếp** (đảm bảo thời gian tải **≤ 60 giây** – **K1**), kiểm tra chứng chỉ **HTTPS** (**K2**), kiểm tra dữ liệu động **M1–M7** & **tải CV PDF** (**K4**), và xác nhận khách công khai bị chặn `401` với các API quản trị/xác thực.

2. Kiểm thử thủ công **K10** trên trình duyệt ẩn danh:
   - Đăng nhập `/login` bằng tài khoản `ADMIN` → sửa thử 1 mục trong `/admin` và tải lại `https://ngminhtue.id.vn` để thấy cập nhật ngay lập tức.
   - Thử upload 1 ảnh/PDF kiểm tra kết nối Cloudinary.
   - Bấm **“Khôi phục dữ liệu demo”** (nếu cần đưa về trạng thái sạch ban đầu trước khi nộp bài).
