import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

type DbHealthState = "connected" | "not_configured" | "error";

async function checkDatabaseState(): Promise<DbHealthState> {
  if (!process.env.DATABASE_URL) {
    return "not_configured";
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    return "connected";
  } catch {
    return "error";
  }
}

const DIGITAL_DOMAINS = [
  {
    code: "01",
    name: "Khai thác dữ liệu & thông tin",
    note: "Truy vấn SQL, phân tích cấu trúc dữ liệu, kiểm chứng nguồn tài liệu kỹ thuật.",
  },
  {
    code: "02",
    name: "Giao tiếp & hợp tác trong môi trường số",
    note: "Quản trị Git workflow, review mã nguồn và làm việc nhóm minh bạch.",
  },
  {
    code: "03",
    name: "Sáng tạo nội dung số",
    note: "Thiết kế giao diện Web Responsive, trực quan hóa năng lực và tài liệu kỹ thuật.",
  },
  {
    code: "04",
    name: "An toàn số",
    note: "Băm mật khẩu bcryptjs, JWT HttpOnly cookie, cách ly biến môi trường và chống lộ dữ liệu nhạy cảm.",
  },
  {
    code: "05",
    name: "Giải quyết vấn đề",
    note: "Thiết kế luồng xác thực minh chứng SHA-256 kết hợp PostgreSQL Trigger chống làm giả.",
  },
  {
    code: "06",
    name: "Ứng dụng trí tuệ nhân tạo (AI)",
    note: "Khai thác AI có kiểm soát, đối chiếu kiểm chứng mã nguồn và minh bạch nhật ký AI_USAGE_LOG.",
  },
];

const MODULE_MAP = [
  {
    code: "M1",
    title: "Giới thiệu & Định danh",
    desc: "Thông tin định danh sinh viên UTE, mục tiêu nghề nghiệp, liên hệ & tải CV PDF.",
  },
  {
    code: "M2",
    title: "Học vấn",
    desc: "Dòng thời gian học tập tại ĐH Sư phạm Kỹ thuật – ĐHĐN và đồ án tiêu biểu.",
  },
  {
    code: "M3",
    title: "Kỹ năng & Năng lực số",
    desc: "Biểu đồ năng lực tham chiếu 6 miền Thông tư 02/2025/TT-BGDĐT kèm minh chứng.",
  },
  {
    code: "M4",
    title: "Dự án & Sản phẩm",
    desc: "Trình bày theo cấu trúc Vấn đề → Vai trò → Công cụ → Kết quả → Minh chứng.",
  },
  {
    code: "M5",
    title: "Thành tích & Chứng chỉ",
    desc: "Huy hiệu Đã xác thực kèm mã QR đối chiếu /verify/[id] & bảo vệ SHA-256.",
  },
  {
    code: "M6",
    title: "Hoạt động & Kinh nghiệm",
    desc: "Danh sách thực tập, làm thêm, CLB học thuật, tình nguyện và Đoàn – Hội theo năm.",
  },
  {
    code: "M7",
    title: "Blog & Nhật ký phát triển",
    desc: "Chia sẻ kiến thức kỹ thuật, thiết kế kiến trúc hệ thống và quá trình rèn luyện.",
  },
];

const DB_BADGE_MAP: Record<
  DbHealthState,
  { label: string; className: string }
> = {
  connected: {
    label: "PostgreSQL: Đã kết nối",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  not_configured: {
    label: "PostgreSQL: Chờ cấu hình DATABASE_URL (Giai đoạn 2)",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  error: {
    label: "PostgreSQL: Đang ngoại tuyến",
    className: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

export default async function HomePage() {
  const dbState = await checkDatabaseState();
  const dbBadge = DB_BADGE_MAP[dbState];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              e-Portfolio 2026 · Bảng A (Tự phát triển có CSDL)
            </p>
            <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
              Nguyễn Minh Tuệ — ngminhtue.id.vn
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${dbBadge.className}`}
            >
              {dbBadge.label}
            </span>
            <Link
              href="/api/health"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Kiểm tra /api/health
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* M1 Hero */}
        <section
          aria-labelledby="m1-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-blue-700 px-2 py-0.5 text-xs font-bold text-white">
                  M1
                </span>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                  https://ngminhtue.id.vn
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  ĐH Sư phạm Kỹ thuật – ĐHĐN (UTE)
                </span>
              </div>
              <h2
                id="m1-heading"
                className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
              >
                Nguyễn Minh Tuệ
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Hồ sơ năng lực số định danh chính chủ gắn tên miền quốc gia{" "}
                <strong className="text-slate-900">.id.vn</strong>. Hệ thống
                được xây dựng trên kiến trúc{" "}
                <strong className="text-slate-900">
                  Next.js (TypeScript) + Prisma ORM + PostgreSQL + Docker
                </strong>{" "}
                với phân quyền 3 vai trò (GUEST, ADMIN, VERIFIER) và cơ chế
                chứng thực minh chứng chống làm giả bằng mã băm SHA-256.
              </p>
            </div>

            <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:flex-col">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
                <p className="font-semibold text-slate-900">
                  Trạng thái triển khai (Giai đoạn 1)
                </p>
                <p className="mt-1">
                  Đã sẵn sàng khung Next.js 15, Schema 9 bảng PostgreSQL,
                  Trigger M5 &amp; Docker Compose.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Architecture & RBAC overview */}
        <section
          aria-labelledby="arch-heading"
          className="grid gap-4 md:grid-cols-3"
        >
          <h2 id="arch-heading" className="sr-only">
            Kiến trúc phân quyền và chống làm giả
          </h2>
          <article className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              1. GUEST (Xem công khai)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              Truy cập Dashboard tổng quan M1–M7 không cần đăng nhập, tải CV
              PDF và đối chiếu minh chứng công khai tại <code>/verify/[id]</code>.
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-bold text-slate-900">
              2. ADMIN (Quản trị nội dung)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              Quản trị CRUD toàn bộ dữ liệu M1–M7, upload CV PDF và ảnh dự án;
              không được tự duyệt trạng thái chứng chỉ M5.
            </p>
          </article>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <h3 className="text-sm font-bold text-slate-900">
              3. VERIFIER (Xác thực SHA-256)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              Đối chiếu link/file gốc và duyệt minh chứng. Mọi chỉnh sửa sau
              khi duyệt sẽ kích hoạt PostgreSQL Trigger tự reset về PENDING.
            </p>
          </article>
        </section>

        {/* M1-M7 Module Map */}
        <section
          aria-labelledby="modules-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="modules-heading"
              className="text-lg font-bold text-slate-900"
            >
              Cấu trúc 7 phân hệ Dashboard (M1–M7)
            </h2>
            <span className="text-xs font-medium text-slate-500">
              Sẽ nạp dữ liệu động 100% từ PostgreSQL ở Giai đoạn 2–3
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODULE_MAP.map((item) => (
              <div
                key={item.code}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                    {item.code}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* M3 6 Digital Domains preview */}
        <section
          aria-labelledby="domains-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="domains-heading"
              className="text-lg font-bold text-slate-900"
            >
              M3 · Khung 6 miền năng lực số (Thông tư 02/2025/TT-BGDĐT)
            </h2>
            <span className="text-xs font-medium text-blue-700">
              Tham chiếu chuẩn cuộc thi e-Portfolio UTE 2026
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DIGITAL_DOMAINS.map((domain) => (
              <div
                key={domain.code}
                className="rounded-xl border border-slate-200 p-3.5"
              >
                <p className="text-xs font-bold text-blue-700">
                  Miền {domain.code}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                  {domain.name}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {domain.note}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-2 px-4 text-xs text-slate-600 sm:flex-row sm:px-6">
          <span>
            Chủ sở hữu: <strong>Nguyễn Minh Tuệ</strong> · Tên miền:{" "}
            <strong>ngminhtue.id.vn</strong>
          </span>
          <span>
            Chủ đề: “Dấu ấn UTE – Định danh số, kiến tạo năng lực” (2026)
          </span>
        </div>
      </footer>
    </div>
  );
}
