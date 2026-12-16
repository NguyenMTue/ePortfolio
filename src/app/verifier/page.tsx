import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/LogoutButton";

export const dynamic = "force-dynamic";

interface CertificateQueueCounts {
  connected: boolean;
  pending: number;
  verified: number;
  rejected: number;
}

async function loadQueueCounts(): Promise<CertificateQueueCounts> {
  if (!process.env.DATABASE_URL) {
    return { connected: false, pending: 0, verified: 0, rejected: 0 };
  }

  try {
    const [pending, verified, rejected] = await Promise.all([
      prisma.certificate.count({ where: { status: "PENDING" } }),
      prisma.certificate.count({ where: { status: "VERIFIED" } }),
      prisma.certificate.count({ where: { status: "REJECTED" } }),
    ]);
    return { connected: true, pending, verified, rejected };
  } catch {
    return { connected: false, pending: 0, verified: 0, rejected: 0 };
  }
}

export default async function VerifierPage() {
  const session = await requireRole(["VERIFIER"]);
  if (!session) {
    redirect("/login?next=/verifier");
  }

  const queue = await loadQueueCounts();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Cổng Xác thực Minh chứng M5 · RBAC Guard
            </p>
            <h1 className="text-lg font-bold text-slate-900">
              Bảng điều khiển VERIFIER — ngminhtue.id.vn
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
              VERIFIER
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
            Phiên người xác thực hiện tại
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Tài khoản: <strong>{session.fullName}</strong> ({session.email}) ·
            Quyền: <code>{session.role}</code> (chỉ được đối chiếu &amp; duyệt
            M5, không sửa dữ liệu M1–M7).
          </p>
          <p className="mt-2 text-xs text-slate-600">
            Trạng thái DB:{" "}
            <strong>
              {queue.connected ? "Đã kết nối PostgreSQL" : "Chưa kết nối DB"}
            </strong>
            . Hàng chờ đối chiếu link/file gốc và thao tác{" "}
            <code>VERIFIED / REJECTED</code> khóa mã <code>SHA-256</code> sẽ
            được hoàn thiện ở <strong>Task 2.3</strong>.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <p className="text-xs font-bold text-amber-800">
              CHỜ DUYỆT (PENDING)
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {queue.connected ? queue.pending : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
            <p className="text-xs font-bold text-emerald-800">
              ĐÃ XÁC THỰC (VERIFIED)
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {queue.connected ? queue.verified : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
            <p className="text-xs font-bold text-rose-800">
              TỪ CHỐI (REJECTED)
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {queue.connected ? queue.rejected : "—"}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
