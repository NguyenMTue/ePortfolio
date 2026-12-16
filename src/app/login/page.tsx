import Link from "next/link";
import { LoginForm } from "@/components/LoginForm";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = await searchParams;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-6 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            e-Portfolio · ngminhtue.id.vn
          </p>
          <h1 className="text-xl font-bold text-slate-900">
            Đăng nhập hệ thống (Quản trị &amp; Xác thực)
          </h1>
          <p className="text-xs leading-relaxed text-slate-600">
            Dùng cho tài khoản <strong>ADMIN</strong> (quản trị nội dung M1–M7)
            và <strong>VERIFIER</strong> (đối chiếu, duyệt minh chứng M5).
          </p>
        </div>

        <LoginForm nextPath={resolvedParams.next} />

        <div className="mt-6 border-t border-slate-200 pt-4 text-center">
          <Link
            href="/"
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            ← Quay lại Dashboard công khai
          </Link>
        </div>
      </div>
    </div>
  );
}
