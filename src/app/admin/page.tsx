import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

interface ModuleCounts {
  connected: boolean;
  profile: number;
  educations: number;
  skills: number;
  projects: number;
  certificates: number;
  activities: number;
  posts: number;
}

async function loadModuleCounts(): Promise<ModuleCounts> {
  if (!process.env.DATABASE_URL) {
    return {
      connected: false,
      profile: 0,
      educations: 0,
      skills: 0,
      projects: 0,
      certificates: 0,
      activities: 0,
      posts: 0,
    };
  }

  try {
    const [
      profile,
      educations,
      skills,
      projects,
      certificates,
      activities,
      posts,
    ] = await Promise.all([
      prisma.profile.count(),
      prisma.education.count(),
      prisma.skill.count(),
      prisma.project.count(),
      prisma.certificate.count(),
      prisma.activity.count(),
      prisma.post.count(),
    ]);

    return {
      connected: true,
      profile,
      educations,
      skills,
      projects,
      certificates,
      activities,
      posts,
    };
  } catch {
    return {
      connected: false,
      profile: 0,
      educations: 0,
      skills: 0,
      projects: 0,
      certificates: 0,
      activities: 0,
      posts: 0,
    };
  }
}

export default async function AdminPage() {
  const session = await requireRole(["ADMIN"]);
  if (!session) {
    redirect("/login?next=/admin");
  }

  const counts = await loadModuleCounts();

  const modules = [
    { code: "M1", label: "Hồ sơ cá nhân (profile)", count: counts.profile },
    { code: "M2", label: "Học vấn (educations)", count: counts.educations },
    { code: "M3", label: "Kỹ năng & Năng lực số (skills)", count: counts.skills },
    { code: "M4", label: "Dự án & Sản phẩm (projects)", count: counts.projects },
    { code: "M5", label: "Chứng chỉ & Minh chứng (certificates)", count: counts.certificates },
    { code: "M6", label: "Hoạt động theo năm (activities)", count: counts.activities },
    { code: "M7", label: "Blog & Nhật ký (posts)", count: counts.posts },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Khu vực Quản trị · RBAC Guard
            </p>
            <h1 className="text-lg font-bold text-slate-900">
              Bảng điều khiển ADMIN — ngminhtue.id.vn
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">
              ADMIN
            </span>
            <Link
              href="/"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Xem Dashboard công khai
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900">
            Phiên đăng nhập hiện tại
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Tài khoản: <strong>{session.fullName}</strong> ({session.email}) ·
            Quyền: <code>{session.role}</code> (đã xác thực từ DB và JWT
            HttpOnly cookie).
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Trạng thái DB:{" "}
            <strong>
              {counts.connected ? "Đã kết nối PostgreSQL" : "Chưa kết nối DB"}
            </strong>
            . Giao diện CRUD chi tiết M1–M7, upload CV PDF/ảnh và nút Reset dữ
            liệu demo sẽ được hoàn thiện ở <strong>Task 2.2</strong>.
          </p>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((item) => (
            <div
              key={item.code}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <span className="rounded bg-slate-900 px-2 py-0.5 text-xs font-bold text-white">
                {item.code}
              </span>
              <h3 className="mt-2 text-sm font-semibold text-slate-900">
                {item.label}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                {counts.connected
                  ? `Số bản ghi hiện có: ${item.count}`
                  : "Chưa kết nối DB"}
              </p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
