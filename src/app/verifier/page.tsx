import Link from "next/link";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LogoutButton } from "@/components/LogoutButton";
import { VerifierWorkspace } from "@/components/verifier/VerifierWorkspace";

export const dynamic = "force-dynamic";

async function checkDbConnected(): Promise<boolean> {
  if (!process.env.DATABASE_URL) {
    return false;
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export default async function VerifierPage() {
  const session = await requireRole(["VERIFIER"]);
  if (!session) {
    redirect("/login?next=/verifier");
  }

  const connected = await checkDbConnected();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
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

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6">
        <VerifierWorkspace
          initialConnected={connected}
          sessionEmail={session.email}
          sessionFullName={session.fullName}
        />
      </main>
    </div>
  );
}
