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

const COMPETENCY_GROUPS = [
  {
    label: "Ngôn ngữ lập trình",
    items: ["C#", "JavaScript", "TypeScript", "SQL"],
  },
  {
    label: "Frontend",
    items: ["React", "Next.js", "Tailwind CSS", "Ant Design"],
  },
  {
    label: "Backend Frameworks",
    items: [
      "ASP.NET Core Web API",
      "Entity Framework Core",
      "Minimal APIs",
      "MediatR",
      "Prisma ORM",
    ],
  },
  {
    label: "Cơ sở dữ liệu",
    items: ["PostgreSQL", "SQL Server", "MySQL", "Redis", "pgvector"],
  },
  {
    label: "DevOps & Công cụ",
    items: ["Git / GitHub", "Docker", "AWS", "CI/CD", "n8n", "FFmpeg"],
  },
  {
    label: "Kiến trúc & Mẫu thiết kế",
    items: [
      "OOP",
      "MVC",
      "Clean Architecture",
      "CQRS (Basic)",
      "Repository & Unit of Work",
      "RESTful APIs",
    ],
  },
];

const DIGITAL_DOMAINS = [
  {
    code: "01",
    name: "Khai thác dữ liệu & thông tin",
    score: 88,
    evidence:
      "Thiết kế PostgreSQL 21 migrations, tìm kiếm ngữ nghĩa pgvector, SQL Server & EF Core.",
  },
  {
    code: "02",
    name: "Giao tiếp & hợp tác trong môi trường số",
    score: 85,
    evidence:
      "Quản lý source qua Git/GitHub, điều phối nhóm trong vai trò Backend Lead & PM, CI/CD.",
  },
  {
    code: "03",
    name: "Sáng tạo nội dung số",
    score: 82,
    evidence:
      "Xây dựng UI với React/Next.js/Tailwind CSS và pipeline AI Video 9:16 bằng FFmpeg.",
  },
  {
    code: "04",
    name: "An toàn số",
    score: 86,
    evidence:
      "Áp dụng PostgreSQL RLS, RBAC Identity & JWT, chống gian lận click affiliate, bcryptjs & SHA-256.",
  },
  {
    code: "05",
    name: "Giải quyết vấn đề",
    score: 90,
    evidence:
      "Tối ưu Supavisor đạt 1.000+ VUs (p95 < 20ms), import Excel bất đồng bộ dry-run, NUnit & Moq.",
  },
  {
    code: "06",
    name: "Ứng dụng trí tuệ nhân tạo (AI)",
    score: 84,
    evidence:
      "Xây dựng AI Sales Agent, AI Video Generation Engine (Muse2API) và tự động hóa workflow n8n.",
  },
];

const REAL_PROJECTS = [
  {
    order: "01",
    name: "AI Travel Reseller Platform",
    role: "Backend Lead & PM",
    problem:
      "Tự động hóa quy trình tiếp thị liên kết du lịch, chống gian lận lượt click và đối soát hoa hồng thời gian thực dưới tải đồng thời cao.",
    tools: [
      "Next.js",
      "TypeScript",
      "Supabase (PostgreSQL, pgvector)",
      "n8n",
      "FFmpeg",
      "Muse2API",
    ],
    results: [
      "Thiết kế lược đồ PostgreSQL với 21 migrations, chính sách Row-Level Security (RLS), pgvector và Supavisor connection pooling đạt 1.000+ concurrent VUs (p95 < 20ms).",
      "Xây dựng dịch vụ định tuyến affiliate (/r/[code]) lọc bot, chống gian lận click, phân tích user-agent và tính hoa hồng thời gian thực qua RPC.",
      "Phát triển AI Video Generation Engine (FFmpeg, Node.js, Muse2API) xuất video ngắn 9:16 có hiệu ứng 2.5D parallax và tự động cân bằng âm thanh 3 lớp.",
      "Tích hợp database triggers & webhooks với n8n và AI Sales Agent để tự động tạo nội dung, đối soát đơn hàng và kiểm tra link thanh toán.",
    ],
    repoUrl: "https://github.com/NguyenMTue/ai-travel-reseller",
    repoLabel: "github.com/NguyenMTue/ai-travel-reseller",
  },
  {
    order: "02",
    name: "ManagerAttendance",
    role: "Fullstack .NET Developer",
    problem:
      "Quản lý chấm công đa vai trò (Developer, QA, Manager) và xử lý nhập liệu Excel hàng loạt dễ phát sinh lỗi định dạng, thiếu kiểm thử hợp đồng nghiệp vụ.",
    tools: [
      ".NET 10",
      "ASP.NET Core",
      "EF Core",
      "SQL Server",
      "Next.js",
      "JWT",
      "ExcelDataReader",
      "NUnit & Moq",
    ],
    results: [
      "Thiết kế RESTful API trên .NET 10 theo mẫu Repository & Unit of Work và kế thừa EF Core TPH cho các thực thể Developer, QA, Manager.",
      "Xây dựng pipeline import Excel bất đồng bộ (ExcelDataReader) hỗ trợ tiêu đề song ngữ, kiểm tra thử (dry-run validation) và báo cáo lỗi chi tiết.",
      "Triển khai phân quyền RBAC đa tầng với ASP.NET Core Identity & JWT, kết nối cả giao diện Web Next.js lẫn Console Client tương tác.",
      "Tự động hóa chấm công check-in/check-out, phân loại trạng thái và bảo vệ logic nghiệp vụ bằng unit test với NUnit & Moq.",
    ],
    repoUrl: "https://github.com/NguyenMTue/ManagerAttendance",
    repoLabel: "github.com/NguyenMTue/ManagerAttendance",
  },
  {
    order: "03",
    name: "Movie Reservation Website",
    role: "Backend Developer",
    problem:
      "Hệ thống đặt vé xem phim cần phân hệ quản lý danh mục thể loại (Genre) chuẩn RESTful, đảm bảo tính toàn vẹn dữ liệu đầu vào trước khi tích hợp đặt vé.",
    tools: [
      "ASP.NET Core",
      "Entity Framework Core",
      "SQL Server",
      "Redis",
      "Postman",
    ],
    results: [
      "Phát triển các RESTful API endpoints hoàn chỉnh cho phân hệ Genre trong hệ thống đặt vé rạp chiếu phim bằng ASP.NET Core.",
      "Triển khai đầy đủ thao tác CRUD quản lý thể loại phim với Entity Framework Core và SQL Server.",
      "Chuẩn hóa kiểm tra hợp lệ dữ liệu (validation) và kiểm thử toàn bộ API endpoints bằng Postman.",
    ],
    repoUrl: "https://github.com/NguyenHuuDinh135/MovieReservation",
    repoLabel: "github.com/NguyenHuuDinh135/MovieReservation",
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
        {/* M1: Profile & Identity */}
        <section
          aria-labelledby="m1-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-blue-700 px-2 py-0.5 text-xs font-bold text-white">
                  M1
                </span>
                <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                  Backend Developer Intern
                </span>
                <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                  https://ngminhtue.id.vn
                </span>
              </div>

              <div>
                <h2
                  id="m1-heading"
                  className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl"
                >
                  Nguyễn Minh Tuệ
                </h2>
                <p className="mt-1 text-sm font-medium text-blue-800">
                  Ngành Kỹ thuật Phần mềm (Software Engineering) · ĐH Sư phạm Kỹ
                  thuật – ĐHĐN · GPA 3.36 / 4.0
                </p>
              </div>

              <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
                Sinh viên năm 4 ngành Kỹ thuật Phần mềm tại Trường Đại học Sư
                phạm Kỹ thuật – Đại học Đà Nẵng, định hướng phát triển{" "}
                <strong className="text-slate-900">
                  .NET (C#, ASP.NET Core)
                </strong>
                ,{" "}
                <strong className="text-slate-900">
                  Next.js / TypeScript
                </strong>{" "}
                và kiến trúc phần mềm. Quan tâm các công nghệ mới như IoT và ứng
                dụng AI, mong muốn tham gia đóng góp trực tiếp vào các dự án
                phần mềm thực tế.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href="https://github.com/NguyenMTue"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                >
                  GitHub: github.com/NguyenMTue
                </a>
                <a
                  href="mailto:nguyenmtue3823@gmail.com"
                  className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                >
                  Email: nguyenmtue3823@gmail.com
                </a>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-2 lg:w-72">
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
                <p className="font-bold text-slate-900">
                  Hồ sơ CV PDF (Mục M1)
                </p>
                <p className="mt-1 leading-relaxed">
                  Nút tải CV PDF công khai sẽ được kích hoạt động ở Giai đoạn 2
                  sau khi chuẩn hóa định dạng PDF (bỏ trang trắng) và cấu hình
                  lưu trữ Cloudinary / Docker volume.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* M2: Education */}
        <section
          aria-labelledby="m2-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                M2
              </span>
              <h2 id="m2-heading" className="text-lg font-bold text-slate-900">
                Học vấn (Timeline)
              </h2>
            </div>
            <span className="text-xs font-semibold text-blue-700">
              09/2023 – Hiện tại
            </span>
          </div>

          <div className="border-l-2 border-blue-200 pl-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                Trường Đại học Sư phạm Kỹ thuật – Đại học Đà Nẵng (UTE)
              </h3>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                GPA: 3.36 / 4.0
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-slate-700">
              Chuyên ngành: Kỹ thuật Phần mềm (Software Engineering)
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
              <strong>Học phần tiêu biểu:</strong> Cấu trúc dữ liệu &amp; Giải
              thuật (Data Structures &amp; Algorithms), Lập trình hướng đối
              tượng (OOP), Hệ quản trị Cơ sở dữ liệu (Database Systems), Điện
              toán đám mây (Cloud Computing).
            </p>
          </div>
        </section>

        {/* M3: Competencies & 6 Digital Domains */}
        <section
          aria-labelledby="m3-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                M3
              </span>
              <h2 id="m3-heading" className="text-lg font-bold text-slate-900">
                Kỹ năng chuyên môn &amp; 6 Miền Năng lực số (TT 02/2025/TT-BGDĐT)
              </h2>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {COMPETENCY_GROUPS.map((group) => (
              <div
                key={group.label}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  {group.label}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {group.items.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-800"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DIGITAL_DOMAINS.map((domain) => (
              <div
                key={domain.code}
                className="rounded-xl border border-slate-200 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-blue-700">
                    Miền {domain.code}
                  </p>
                  <span className="text-xs font-bold text-slate-900">
                    {domain.score}%
                  </span>
                </div>
                <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                  {domain.name}
                </h3>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${domain.score}%` }}
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {domain.evidence}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* M4: 3 Real Projects */}
        <section
          aria-labelledby="m4-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                M4
              </span>
              <h2 id="m4-heading" className="text-lg font-bold text-slate-900">
                Dự án &amp; Sản phẩm tiêu biểu (03 dự án thật)
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Cấu trúc: Vấn đề → Vai trò → Công cụ → Kết quả → Minh chứng
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {REAL_PROJECTS.map((project) => (
              <article
                key={project.name}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-blue-700">
                        Dự án {project.order}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {project.name}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-800">
                      {project.role}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700">
                    <strong>Vấn đề:</strong> {project.problem}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {project.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>

                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Kết quả &amp; Đóng góp:
                    </p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-600">
                      {project.results.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 border-t border-slate-200 pt-3">
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex break-all text-xs font-semibold text-blue-700 underline-offset-2 hover:underline"
                  >
                    Minh chứng Repo: {project.repoLabel} →
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* M5 / M6 / M7 & RBAC Architecture */}
        <section
          aria-labelledby="arch-heading"
          className="grid gap-4 md:grid-cols-3"
        >
          <h2 id="arch-heading" className="sr-only">
            Phân hệ xác thực minh chứng và phân quyền hệ thống
          </h2>
          <article className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
                M5
              </span>
              <h3 className="text-sm font-bold text-slate-900">
                Chứng thực &amp; Chống làm giả SHA-256
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Admin tạo/sửa chứng chỉ ở trạng thái <code>PENDING</code>;{" "}
              <code>VERIFIER</code> đối chiếu link/file gốc để khóa{" "}
              <code>VERIFIED</code>. PostgreSQL Trigger tự động reset về{" "}
              <code>PENDING</code> nếu có chỉnh sửa sau duyệt.
            </p>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-bold text-white">
                M6 · M7
              </span>
              <h3 className="text-sm font-bold text-slate-900">
                Hoạt động theo năm &amp; Blog kỹ thuật
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Đọc động 100% từ PostgreSQL (bảng <code>activities</code> và{" "}
              <code>posts</code>) trong Giai đoạn 2–3, kèm trang chi tiết{" "}
              <code>/projects/[slug]</code>, <code>/blog/[slug]</code> và{" "}
              <code>/verify/[id]</code>.
            </p>
          </article>

          <article className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
            <div className="flex items-center gap-2">
              <span className="rounded bg-blue-700 px-1.5 py-0.5 text-[11px] font-bold text-white">
                RBAC
              </span>
              <h3 className="text-sm font-bold text-slate-900">
                Phân quyền 3 vai trò &amp; Tái lập Docker
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Tách biệt <code>GUEST</code> (công khai), <code>ADMIN</code>{" "}
              (CRUD) và <code>VERIFIER</code> (duyệt M5) bằng{" "}
              <code>bcryptjs</code> + JWT <code>HttpOnly</code> cookie; dựng lại
              1 lệnh qua <code>docker compose up</code>.
            </p>
          </article>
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
