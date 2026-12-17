import Image from "next/image";
import Link from "next/link";
import {
  ACTIVITY_TYPE_LABELS,
  SKILL_CATEGORY_LABELS,
} from "@/components/admin/types";
import { DigitalCompetencyRadar } from "@/components/portfolio/DigitalCompetencyRadar";
import {
  MobileTopNav,
  MouseSpotlight,
  SidebarScrollNav,
} from "@/components/portfolio/PortfolioSpotlightNav";
import {
  getPublicPortfolioData,
  isSafePublicHref,
  type PublicActivity,
} from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-300";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "EP";
  }
  return parts
    .slice(-3)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDateVi(iso: string | null | undefined): string {
  if (!iso) {
    return "—";
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso.slice(0, 10);
  }
  return d.toLocaleDateString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

function groupActivitiesByYear(
  activities: PublicActivity[],
): Array<{ year: number; items: PublicActivity[] }> {
  const map = new Map<number, PublicActivity[]>();
  for (const act of activities) {
    const existing = map.get(act.year) ?? [];
    existing.push(act);
    map.set(act.year, existing);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, items]) => ({ year, items }));
}

function SectionHeading({
  code,
  title,
  meta,
}: {
  code: string;
  title: string;
  meta?: string;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
      <div className="flex items-center gap-2.5">
        <span className="rounded-md border border-teal-400/30 bg-teal-400/10 px-2 py-0.5 text-[11px] font-bold tracking-wider text-teal-300">
          {code}
        </span>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-100 sm:text-base">
          {title}
        </h2>
      </div>
      {meta && (
        <span className="text-xs font-medium text-slate-400">{meta}</span>
      )}
    </div>
  );
}

export default async function HomePage() {
  const data = await getPublicPortfolioData();
  const {
    profile,
    educations,
    domainSummary,
    projects,
    certificates,
    activities,
    posts,
  } = data;

  const groupedActivities = groupActivitiesByYear(activities);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0f172a] text-slate-300 selection:bg-teal-300 selection:text-teal-950">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-teal-300 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-slate-950 focus:outline-none focus:ring-2 focus:ring-teal-200"
      >
        Bỏ qua đến nội dung chính
      </a>

      <MouseSpotlight />
      <MobileTopNav brandName={profile?.fullName} />

      {data.dbState !== "connected" || !profile ? (
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex max-w-4xl flex-col gap-6 px-5 py-12 focus:outline-none sm:px-8"
        >
          <section className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Trạng thái dữ liệu công khai
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-100">
              e-Portfolio 2026 — ngminhtue.id.vn
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
              {data.dbState === "not_configured"
                ? "Ứng dụng chưa được cấu hình biến môi trường DATABASE_URL để đọc dữ liệu động từ PostgreSQL."
                : data.dbState === "error"
                  ? "Không thể kết nối tới PostgreSQL lúc này. Vui lòng kiểm tra lại dịch vụ cơ sở dữ liệu."
                  : "Cơ sở dữ liệu đã kết nối nhưng chưa có dữ liệu hồ sơ M1. Vui lòng chạy seed hoặc đăng nhập Admin để khởi tạo dữ liệu."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href="/api/health"
                className={`rounded-lg border border-slate-700 bg-slate-900/80 px-3.5 py-2 text-slate-200 transition hover:border-teal-400/40 hover:text-teal-300 ${FOCUS_RING}`}
              >
                Kiểm tra /api/health
              </Link>
              <Link
                href="/login"
                className={`rounded-lg bg-teal-300 px-3.5 py-2 font-bold text-slate-950 transition hover:bg-teal-200 ${FOCUS_RING}`}
              >
                Đăng nhập Admin / Verifier
              </Link>
            </div>
          </section>
        </main>
      ) : (
        <div className="mx-auto min-h-screen max-w-screen-xl px-5 py-8 sm:px-8 md:px-12 lg:flex lg:justify-between lg:gap-12 lg:px-16 lg:py-0">
          {/* LEFT STICKY SIDEBAR: M1 IDENTITY, SCROLL-SPY NAV & CONTACT */}
          <header className="min-w-0 lg:sticky lg:top-0 lg:flex lg:max-h-screen lg:w-[42%] lg:flex-col lg:justify-between lg:overflow-y-auto lg:py-14">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-bold tracking-tight text-teal-300">
                  M1 · ngminhtue.id.vn
                </span>
                <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                  {profile.cohort}
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                {isSafePublicHref(profile.avatarUrl) ? (
                  <Image
                    src={profile.avatarUrl}
                    alt={`Ảnh chân dung ${profile.fullName}`}
                    width={88}
                    height={88}
                    unoptimized
                    className="h-20 w-20 shrink-0 rounded-2xl border border-slate-700/90 object-cover sm:h-22 sm:w-22"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label={`Biểu trưng chữ cái viết tắt của ${profile.fullName}`}
                    className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-teal-400/30 bg-gradient-to-br from-teal-400/20 via-slate-800 to-slate-900 text-xl font-bold tracking-tight text-teal-300 sm:h-22 sm:w-22"
                  >
                    {getInitials(profile.fullName)}
                  </div>
                )}

                <div className="min-w-0">
                  <h1 className="text-3xl font-bold tracking-tight text-slate-100 sm:text-4xl">
                    {profile.fullName}
                  </h1>
                  <p className="mt-1.5 text-sm font-semibold text-teal-300 sm:text-base">
                    {profile.headline}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-400 sm:text-sm">
                {profile.university} · Ngành{" "}
                <strong className="font-semibold text-slate-200">
                  {profile.major}
                </strong>
              </p>

              {/* Primary CTA: Download / Preview CV PDF */}
              <div className="mt-5 flex flex-wrap gap-2.5">
                {isSafePublicHref(profile.cvPdfUrl) ? (
                  <>
                    <a
                      href={profile.cvPdfUrl}
                      download="CV_NguyenMinhTue.pdf"
                      className={`inline-flex items-center justify-center rounded-xl bg-teal-300 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-200 ${FOCUS_RING}`}
                    >
                      Tải CV PDF ↓
                    </a>
                    <a
                      href={profile.cvPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-teal-400/50 hover:text-teal-300 ${FOCUS_RING}`}
                    >
                      Xem CV ↗
                    </a>
                  </>
                ) : (
                  <span className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2 text-xs font-medium text-slate-400">
                    Chưa đính kèm file CV PDF
                  </span>
                )}
              </div>

              {/* Desktop Scroll-Spy Nav */}
              <div className="mt-7 hidden lg:block">
                <SidebarScrollNav />
              </div>
            </div>

            {/* Bottom Contact Links & Portal Access */}
            <div className="mt-7 space-y-3 border-t border-slate-800/80 pt-5 lg:mt-6">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <a
                  href={`mailto:${profile.contactEmail}`}
                  className={`max-w-full break-all rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-slate-300 transition hover:border-teal-400/40 hover:text-teal-300 ${FOCUS_RING}`}
                >
                  {profile.contactEmail}
                </a>
                {isSafePublicHref(profile.githubUrl) && (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-slate-300 transition hover:border-teal-400/40 hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    GitHub ↗
                  </a>
                )}
                {isSafePublicHref(profile.linkedinUrl) && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5 text-slate-300 transition hover:border-teal-400/40 hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    LinkedIn ↗
                  </a>
                )}
                {isSafePublicHref(profile.websiteUrl) && (
                  <a
                    href={profile.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`rounded-lg border border-teal-400/25 bg-teal-400/10 px-2.5 py-1.5 text-teal-300 transition hover:bg-teal-400/20 ${FOCUS_RING}`}
                  >
                    ngminhtue.id.vn ↗
                  </a>
                )}
              </div>

              <div className="hidden flex-wrap items-center gap-4 text-xs font-medium text-slate-400 lg:flex">
                <Link
                  href="/login"
                  className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/admin"
                  className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                >
                  Quản trị /admin
                </Link>
                <Link
                  href="/verifier"
                  className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                >
                  Xác thực /verifier
                </Link>
              </div>
            </div>
          </header>

          {/* RIGHT SCROLLABLE CONTENT: M1-M7 DYNAMIC POSTGRESQL */}
          <main
            id="main-content"
            tabIndex={-1}
            className="min-w-0 space-y-14 pt-8 focus:outline-none lg:w-[58%] lg:py-14"
          >
            {/* M1: Giới thiệu & Mục tiêu nghề nghiệp */}
            <section id="m1" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M1"
                title="Giới thiệu & Mục tiêu nghề nghiệp"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-4 sm:p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Giới thiệu bản thân
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {profile.summary}
                  </p>
                </div>
                <div className="rounded-xl border border-teal-400/20 bg-teal-400/5 p-4 sm:p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-300">
                    Mục tiêu nghề nghiệp
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {profile.careerGoal}
                  </p>
                </div>
              </div>
            </section>

            {/* M2: Học vấn (Experience 2-col row layout) */}
            <section id="m2" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M2"
                title="Học vấn & Quá trình đào tạo"
                meta={`${educations.length} mốc đào tạo`}
              />

              {educations.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Chưa có dữ liệu học vấn được công khai.
                </p>
              ) : (
                <ol className="space-y-4">
                  {educations.map((edu) => (
                    <li
                      key={edu.id}
                      className="group grid gap-3 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 transition hover:border-teal-400/30 hover:bg-slate-800/50 sm:grid-cols-8 sm:gap-5 sm:p-5"
                    >
                      <div className="sm:col-span-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {edu.periodLabel}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">
                          Khóa {edu.cohort}
                        </p>
                      </div>

                      <div className="min-w-0 sm:col-span-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-100 transition-colors group-hover:text-teal-300">
                            {edu.school}
                          </h3>
                          {edu.gpa && (
                            <span className="rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-300">
                              GPA: {edu.gpa}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-teal-300">
                          {edu.major}
                        </p>
                        {edu.highlights && (
                          <p className="mt-2 text-sm leading-relaxed text-slate-400">
                            {edu.highlights}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* M3: Kỹ năng & 6 miền năng lực số */}
            <section id="m3" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M3"
                title="Kỹ năng & 6 miền năng lực số"
                meta={`${data.skills.length} kỹ năng kèm minh chứng`}
              />

              <div className="space-y-5">
                <DigitalCompetencyRadar domains={domainSummary} variant="dark" />

                <div className="grid gap-4 sm:grid-cols-2">
                  {domainSummary.map((bucket) => (
                    <div
                      key={bucket.domain}
                      className="min-w-0 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-100">
                          {bucket.label}
                        </h3>
                        <span className="shrink-0 rounded-full border border-teal-400/25 bg-teal-400/10 px-2 py-0.5 text-[11px] font-bold text-teal-300">
                          TB {bucket.averageProficiency}%
                        </span>
                      </div>

                      {bucket.skills.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-400">
                          Chưa có kỹ năng trong miền này.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2.5">
                          {bucket.skills.map((skill) => (
                            <li key={skill.id} className="space-y-1">
                              <div className="flex items-start justify-between gap-2 text-xs">
                                <span className="font-semibold text-slate-200">
                                  {skill.name}
                                </span>
                                <span className="shrink-0 font-bold text-teal-300">
                                  {skill.proficiency}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                                <div
                                  className="h-full rounded-full bg-teal-400"
                                  style={{ width: `${skill.proficiency}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                                <span>
                                  {SKILL_CATEGORY_LABELS[skill.category]}
                                </span>
                                {isSafePublicHref(skill.evidenceUrl) && (
                                  <a
                                    href={skill.evidenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`rounded font-semibold text-teal-300 hover:underline ${FOCUS_RING}`}
                                  >
                                    Minh chứng ↗
                                  </a>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* M4: Dự án & Sản phẩm tiêu biểu (Brittany Chiang #projects style) */}
            <section id="m4" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M4"
                title="Dự án & Sản phẩm tiêu biểu"
                meta={`${projects.length} dự án công khai`}
              />

              {projects.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Chưa có dự án nào được công khai.
                </p>
              ) : (
                <ul className="group/list space-y-4">
                  {projects.map((proj) => {
                    const primaryHref = isSafePublicHref(proj.demoUrl)
                      ? proj.demoUrl
                      : isSafePublicHref(proj.repoUrl)
                        ? proj.repoUrl
                        : null;

                    return (
                      <li
                        key={proj.id}
                        className="group relative grid gap-4 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 transition-all sm:grid-cols-8 sm:gap-5 sm:p-5 lg:hover:!opacity-100 lg:group-hover/list:opacity-60 hover:border-teal-400/35 hover:bg-slate-800/55"
                      >
                        {/* Left Preview Thumbnail / Architecture Metric Card */}
                        <div className="min-w-0 sm:col-span-3">
                          {isSafePublicHref(proj.thumbnailUrl) ? (
                            <div className="overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950">
                              <Image
                                src={proj.thumbnailUrl}
                                alt={`Ảnh minh họa dự án ${proj.title}`}
                                width={800}
                                height={450}
                                unoptimized
                                className="aspect-video w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                              />
                            </div>
                          ) : (
                            <div className="flex h-full min-h-[108px] flex-col justify-between rounded-lg border border-slate-700/80 bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950/40 p-3">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                                  Dự án M4
                                </span>
                                {proj.featured && (
                                  <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                    NỔI BẬT
                                  </span>
                                )}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-100">
                                  {proj.role}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  {proj.tools.slice(0, 3).join(" · ")}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right Narrative + Teal Pill Tech Stack */}
                        <div className="min-w-0 space-y-2.5 sm:col-span-5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="text-base font-bold text-slate-100">
                              {primaryHref ? (
                                <a
                                  href={primaryHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`inline-flex items-baseline gap-1 transition-colors group-hover:text-teal-300 ${FOCUS_RING}`}
                                >
                                  <span>{proj.title}</span>
                                  <span
                                    aria-hidden="true"
                                    className="inline-block text-teal-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                                  >
                                    ↗
                                  </span>
                                </a>
                              ) : (
                                <span className="group-hover:text-teal-300">
                                  {proj.title}
                                </span>
                              )}
                            </h3>
                            {proj.featured && isSafePublicHref(proj.thumbnailUrl) && (
                              <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                NỔI BẬT
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-medium text-teal-300">
                            Vai trò: {proj.role}
                          </p>

                          <p className="text-xs leading-relaxed text-slate-300">
                            <strong className="text-slate-100">Vấn đề:</strong>{" "}
                            {proj.problem}
                          </p>

                          <p className="text-xs leading-relaxed text-slate-300">
                            <strong className="text-slate-100">Kết quả:</strong>{" "}
                            {proj.result}
                          </p>

                          {/* Teal Pill Tech Stack */}
                          <ul
                            aria-label="Công nghệ sử dụng"
                            className="flex flex-wrap gap-1.5 pt-1"
                          >
                            {proj.tools.map((tool) => (
                              <li
                                key={tool}
                                className="rounded-full border border-teal-400/20 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-300"
                              >
                                {tool}
                              </li>
                            ))}
                          </ul>

                          {/* Evidence / Repo / Demo Links */}
                          <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                            {isSafePublicHref(proj.repoUrl) && (
                              <a
                                href={proj.repoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`rounded text-slate-200 transition hover:text-teal-300 hover:underline ${FOCUS_RING}`}
                              >
                                Mã nguồn (Repo) ↗
                              </a>
                            )}
                            {isSafePublicHref(proj.demoUrl) && (
                              <a
                                href={proj.demoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`rounded text-teal-300 transition hover:underline ${FOCUS_RING}`}
                              >
                                Live Demo ↗
                              </a>
                            )}
                            {proj.evidenceUrls
                              .filter(
                                (url) =>
                                  isSafePublicHref(url) &&
                                  url !== proj.repoUrl &&
                                  url !== proj.demoUrl,
                              )
                              .map((url, idx) => (
                                <a
                                  key={url}
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`rounded text-slate-300 transition hover:text-teal-300 hover:underline ${FOCUS_RING}`}
                                >
                                  Minh chứng {idx + 1} ↗
                                </a>
                              ))}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* M5: Thành tích & Chứng chỉ xác thực SHA-256 + QR */}
            <section id="m5" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M5"
                title="Thành tích & Chứng chỉ xác thực SHA-256"
                meta="Quét QR hoặc bấm kiểm chứng công khai"
              />

              {certificates.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Chưa có chứng chỉ nào được công khai.
                </p>
              ) : (
                <div className="space-y-4">
                  {certificates.map((cert) => (
                    <article
                      key={cert.id}
                      className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-800/80 bg-slate-900/50 p-4 transition hover:border-teal-400/30 sm:flex-row sm:p-5"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {cert.isAuthenticVerified ? (
                            <span className="inline-flex items-center rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-300">
                              ✓ Đã xác thực
                            </span>
                          ) : cert.status === "VERIFIED" &&
                            !cert.integrityValid ? (
                            <span className="inline-flex items-center rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                              Sai lệch hash
                            </span>
                          ) : cert.status === "PENDING" ? (
                            <span className="inline-flex items-center rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
                              Chờ xác thực
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-300">
                              Từ chối
                            </span>
                          )}
                          <span className="text-xs text-slate-400">
                            Cấp ngày {cert.issueDate}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-100 sm:text-base">
                          {cert.title}
                        </h3>
                        <p className="text-xs text-slate-300">
                          Đơn vị cấp:{" "}
                          <strong className="text-slate-100">
                            {cert.issuer}
                          </strong>
                        </p>
                        {cert.credentialCode && (
                          <p className="break-all text-xs text-slate-400">
                            Mã chứng chỉ:{" "}
                            <code className="text-slate-200">
                              {cert.credentialCode}
                            </code>
                          </p>
                        )}
                        <p
                          title={cert.contentSha256}
                          className="break-all font-mono text-[11px] text-slate-400"
                        >
                          SHA-256: {cert.contentSha256.slice(0, 16)}…
                          {cert.contentSha256.slice(-8)}
                        </p>

                        {cert.isAuthenticVerified && cert.verifierName && (
                          <p className="text-[11px] text-teal-300">
                            Xác thực bởi{" "}
                            <strong>{cert.verifierName}</strong> (
                            {formatDateVi(cert.verifiedAt)})
                          </p>
                        )}

                        <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                          <Link
                            href={cert.verifyPath}
                            className={`rounded text-teal-300 hover:underline ${FOCUS_RING}`}
                          >
                            Kiểm chứng SHA-256 →
                          </Link>
                          {isSafePublicHref(cert.credentialUrl) && (
                            <a
                              href={cert.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`rounded text-slate-200 hover:text-teal-300 hover:underline ${FOCUS_RING}`}
                            >
                              Nguồn gốc ↗
                            </a>
                          )}
                          {isSafePublicHref(cert.evidenceFileUrl) && (
                            <a
                              href={cert.evidenceFileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`rounded text-slate-300 hover:text-teal-300 hover:underline ${FOCUS_RING}`}
                            >
                              Tệp minh chứng ↗
                            </a>
                          )}
                        </div>
                      </div>

                      <Link
                        href={cert.verifyPath}
                        title={`Mở trang xác thực cho ${cert.title}`}
                        className={`flex shrink-0 flex-col items-center justify-center self-start rounded-xl border border-slate-700 bg-white p-2.5 transition hover:border-teal-300 ${FOCUS_RING}`}
                      >
                        <svg
                          viewBox={`-2 -2 ${cert.qrSvg.size + 4} ${cert.qrSvg.size + 4}`}
                          role="img"
                          aria-label={`Mã QR xác thực ${cert.title}`}
                          className="h-24 w-24"
                        >
                          <rect
                            x={-2}
                            y={-2}
                            width={cert.qrSvg.size + 4}
                            height={cert.qrSvg.size + 4}
                            fill="#ffffff"
                          />
                          <path d={cert.qrSvg.pathData} fill="#0f172a" />
                        </svg>
                        <span className="mt-1 text-[10px] font-bold text-slate-800">
                          Quét QR đối chiếu
                        </span>
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* M6: Hoạt động & Kinh nghiệm theo năm */}
            <section id="m6" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M6"
                title="Hoạt động & Kinh nghiệm theo năm"
                meta={`${activities.length} hoạt động`}
              />

              {groupedActivities.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Chưa có hoạt động nào được công khai.
                </p>
              ) : (
                <div className="space-y-6">
                  {groupedActivities.map((group) => (
                    <div key={group.year} className="space-y-3">
                      <h3 className="inline-flex rounded-full border border-teal-400/25 bg-teal-400/10 px-3 py-1 text-xs font-bold text-teal-300">
                        Năm {group.year}
                      </h3>
                      <div className="space-y-3">
                        {group.items.map((act) => (
                          <div
                            key={act.id}
                            className="group grid gap-3 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 transition hover:border-teal-400/30 hover:bg-slate-800/50 sm:grid-cols-8 sm:gap-5"
                          >
                            <div className="space-y-1.5 sm:col-span-2">
                              <span className="inline-block rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-teal-300">
                                {ACTIVITY_TYPE_LABELS[act.activityType]}
                              </span>
                              <p className="text-xs font-medium text-slate-400">
                                {act.periodLabel}
                              </p>
                            </div>

                            <div className="min-w-0 sm:col-span-6">
                              <h4 className="text-sm font-bold text-slate-100 transition-colors group-hover:text-teal-300">
                                {act.title}
                              </h4>
                              <p className="mt-0.5 text-xs font-medium text-slate-300">
                                {act.organization}
                              </p>
                              {act.description && (
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                                  {act.description}
                                </p>
                              )}
                              {isSafePublicHref(act.evidenceUrl) && (
                                <div className="mt-2">
                                  <a
                                    href={act.evidenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`rounded text-xs font-semibold text-teal-300 hover:underline ${FOCUS_RING}`}
                                  >
                                    Xem minh chứng ↗
                                  </a>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* M7: Blog & Chia sẻ kỹ thuật (Brittany Chiang Writing style) */}
            <section id="m7" className="scroll-mt-28 lg:scroll-mt-14">
              <SectionHeading
                code="M7"
                title="Blog & Nhật ký học tập"
                meta={`${posts.length} bài viết đã xuất bản`}
              />

              {posts.length === 0 ? (
                <p className="text-sm text-slate-400">
                  Chưa có bài viết nào được xuất bản.
                </p>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="group grid gap-4 rounded-xl border border-slate-800/80 bg-slate-900/45 p-4 transition hover:border-teal-400/30 hover:bg-slate-800/50 sm:grid-cols-8 sm:gap-5 sm:p-5"
                    >
                      <div className="min-w-0 sm:col-span-2">
                        {isSafePublicHref(post.coverUrl) ? (
                          <div className="overflow-hidden rounded-lg border border-slate-700/80 bg-slate-950">
                            <Image
                              src={post.coverUrl}
                              alt={`Ảnh bìa bài viết ${post.title}`}
                              width={800}
                              height={420}
                              unoptimized
                              className="aspect-video w-full object-cover"
                            />
                          </div>
                        ) : (
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                            {formatDateVi(post.publishedAt ?? post.createdAt)}
                          </p>
                        )}
                      </div>

                      <div className="min-w-0 space-y-2 sm:col-span-6">
                        {isSafePublicHref(post.coverUrl) && (
                          <p className="text-xs text-slate-400">
                            {formatDateVi(post.publishedAt ?? post.createdAt)}
                          </p>
                        )}
                        <h3 className="text-base font-bold text-slate-100">
                          <Link
                            href={`/blog/${post.slug}`}
                            className={`inline-flex items-baseline gap-1 transition-colors group-hover:text-teal-300 ${FOCUS_RING}`}
                          >
                            <span>{post.title}</span>
                            <span
                              aria-hidden="true"
                              className="text-teal-300 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                            >
                              ↗
                            </span>
                          </Link>
                        </h3>
                        {post.excerpt && (
                          <p className="text-xs leading-relaxed text-slate-400">
                            {post.excerpt}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap gap-1.5">
                            {post.tags.map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-teal-400/20 bg-teal-400/10 px-2.5 py-0.5 text-[11px] font-medium text-teal-300"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                          <Link
                            href={`/blog/${post.slug}`}
                            className={`rounded text-xs font-semibold text-teal-300 hover:underline ${FOCUS_RING}`}
                          >
                            Đọc bài viết →
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-800 pt-6 text-xs text-slate-400">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p>
                  e-Portfolio 2026 (Bảng A) ·{" "}
                  <strong className="text-slate-200">ngminhtue.id.vn</strong> ·
                  Dữ liệu đọc trực tiếp từ PostgreSQL.
                </p>
                <div className="flex flex-wrap gap-4 font-semibold text-slate-300">
                  <Link
                    href="/admin"
                    className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    Quản trị Admin
                  </Link>
                  <Link
                    href="/verifier"
                    className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    Cổng Verifier
                  </Link>
                  <Link
                    href="/api/portfolio"
                    className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    API /api/portfolio
                  </Link>
                  <Link
                    href="/api/health"
                    className={`rounded hover:text-teal-300 ${FOCUS_RING}`}
                  >
                    /api/health
                  </Link>
                </div>
              </div>
            </footer>
          </main>
        </div>
      )}
    </div>
  );
}
