import Link from "next/link";

interface PublicHeaderProps {
  brandName?: string;
}

const NAV_ITEMS = [
  { href: "/#m1", label: "M1 Hồ sơ" },
  { href: "/#m2", label: "M2 Học vấn" },
  { href: "/#m3", label: "M3 Năng lực số" },
  { href: "/#m4", label: "M4 Dự án" },
  { href: "/#m5", label: "M5 Chứng chỉ" },
  { href: "/#m6", label: "M6 Hoạt động" },
  { href: "/#m7", label: "M7 Blog" },
];

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export function PublicHeader({ brandName }: PublicHeaderProps) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:outline-none focus:ring-2 focus:ring-blue-300"
      >
        Bỏ qua đến nội dung chính
      </a>

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center justify-between gap-3">
            <Link
              href="/"
              className={`min-w-0 rounded-md ${FOCUS_RING}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 rounded-md bg-blue-700 px-2 py-0.5 text-xs font-bold tracking-tight text-white">
                  ngminhtue.id.vn
                </span>
                <span className="truncate text-sm font-bold text-slate-900">
                  {brandName ?? "e-Portfolio UTE 2026"}
                </span>
              </div>
            </Link>

            <Link
              href="/login"
              className={`inline-flex shrink-0 items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 lg:hidden ${FOCUS_RING}`}
            >
              Đăng nhập
            </Link>
          </div>

          <nav
            aria-label="Điều hướng các mục e-Portfolio"
            className="flex flex-wrap items-center gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-blue-700 ${FOCUS_RING}`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              className={`ml-1 hidden items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 lg:inline-flex ${FOCUS_RING}`}
            >
              Đăng nhập
            </Link>
          </nav>
        </div>
      </header>
    </>
  );
}
