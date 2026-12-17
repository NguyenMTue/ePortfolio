import Image from "next/image";
import Link from "next/link";
import {
  ACTIVITY_TYPE_LABELS,
  SKILL_CATEGORY_LABELS,
} from "@/components/admin/types";
import { DigitalCompetencyRadar } from "@/components/portfolio/DigitalCompetencyRadar";
import { PublicHeader } from "@/components/portfolio/PublicHeader";
import {
  getPublicPortfolioData,
  isSafePublicHref,
  type PublicActivity,
} from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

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

export default async function HomePage() {
  const data = await getPublicPortfolioData();
  const { profile, educations, domainSummary, projects, certificates, activities, posts } =
    data;

  const groupedActivities = groupActivitiesByYear(activities);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader brandName={profile?.fullName} />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex max-w-6xl flex-col gap-8 overflow-x-hidden px-4 py-8 focus:outline-none sm:px-6"
      >
        {data.dbState !== "connected" || !profile ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
              Trạng thái dữ liệu công khai
            </p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              e-Portfolio 2026 — ngminhtue.id.vn
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-950">
              {data.dbState === "not_configured"
                ? "Ứng dụng chưa được cấu hình biến môi trường DATABASE_URL để đọc dữ liệu động từ PostgreSQL."
                : data.dbState === "error"
                  ? "Không thể kết nối tới PostgreSQL lúc này. Vui lòng kiểm tra lại dịch vụ cơ sở dữ liệu."
                  : "Cơ sở dữ liệu đã kết nối nhưng chưa có dữ liệu hồ sơ M1. Vui lòng chạy seed hoặc đăng nhập Admin để khởi tạo dữ liệu."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
              <Link
                href="/api/health"
                className="rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-slate-800 hover:bg-slate-50"
              >
                Kiểm tra /api/health
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-blue-700 px-3.5 py-2 text-white hover:bg-blue-800"
              >
                Đăng nhập Admin / Verifier
              </Link>
            </div>
          </section>
        ) : (
          <>
            {/* M1: Giới thiệu & Định danh số */}
            <section
              id="m1"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8"
            >
              <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  {isSafePublicHref(profile.avatarUrl) ? (
                    <Image
                      src={profile.avatarUrl}
                      alt={`Ảnh chân dung ${profile.fullName}`}
                      width={112}
                      height={112}
                      unoptimized
                      className="h-24 w-24 shrink-0 rounded-2xl border border-slate-200 object-cover sm:h-28 sm:w-28"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={`Biểu trưng chữ cái viết tắt của ${profile.fullName}`}
                      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-slate-900 text-2xl font-bold tracking-tight text-white sm:h-28 sm:w-28"
                    >
                      {getInitials(profile.fullName)}
                    </div>
                  )}

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-blue-700 px-2 py-0.5 text-[11px] font-bold text-white">
                        M1 · Định danh số
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {profile.cohort}
                      </span>
                    </div>

                    <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                      {profile.fullName}
                    </h1>
                    <p className="text-sm font-semibold text-blue-800 sm:text-base">
                      {profile.headline}
                    </p>
                    <p className="text-xs text-slate-600 sm:text-sm">
                      {profile.university} · Ngành{" "}
                      <strong className="text-slate-800">{profile.major}</strong>
                    </p>
                  </div>
                </div>

                {/* Primary CTA: Download / Preview CV PDF */}
                <div className="flex shrink-0 flex-wrap gap-2.5">
                  {isSafePublicHref(profile.cvPdfUrl) ? (
                    <>
                      <a
                        href={profile.cvPdfUrl}
                        download="CV_NguyenMinhTue.pdf"
                        className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                      >
                        Tải CV PDF ↓
                      </a>
                      <a
                        href={profile.cvPdfUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                      >
                        Xem CV ↗
                      </a>
                    </>
                  ) : (
                    <span className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-600">
                      Chưa đính kèm file CV PDF
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Giới thiệu bản thân
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {profile.summary}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50/60 p-4">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    Mục tiêu nghề nghiệp
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                    {profile.careerGoal}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                <a
                  href={`mailto:${profile.contactEmail}`}
                  className="max-w-full break-all rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                >
                  Email: {profile.contactEmail}
                </a>
                {isSafePublicHref(profile.githubUrl) && (
                  <a
                    href={profile.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-blue-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    GitHub ↗
                  </a>
                )}
                {isSafePublicHref(profile.linkedinUrl) && (
                  <a
                    href={profile.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-blue-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    LinkedIn ↗
                  </a>
                )}
                {isSafePublicHref(profile.websiteUrl) && (
                  <a
                    href={profile.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-emerald-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    Website chính chủ ↗
                  </a>
                )}
              </div>
            </section>

            {/* M2: Học vấn */}
            <section
              id="m2"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M2
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Học vấn &amp; Quá trình đào tạo
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {educations.length} mốc đào tạo
                </span>
              </div>

              {educations.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Chưa có dữ liệu học vấn được công khai.
                </p>
              ) : (
                <ol className="mt-5 space-y-5 border-l-2 border-blue-200 pl-5">
                  {educations.map((edu) => (
                    <li key={edu.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-blue-700"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                          {edu.periodLabel}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          Khóa {edu.cohort}
                        </span>
                        {edu.gpa && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                            GPA: {edu.gpa}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {edu.school}
                      </h3>
                      <p className="text-sm font-semibold text-blue-700">
                        {edu.major}
                      </p>
                      {edu.highlights && (
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                          {edu.highlights}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* M3: Kỹ năng & 6 miền năng lực số */}
            <section
              id="m3"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M3
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Kỹ năng &amp; 6 miền năng lực số
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {data.skills.length} kỹ năng kèm minh chứng
                </span>
              </div>

              <div className="mt-5 grid gap-6 lg:grid-cols-12 lg:items-start">
                <div className="min-w-0 lg:col-span-5">
                  <DigitalCompetencyRadar domains={domainSummary} />
                </div>

                <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:col-span-7">
                  {domainSummary.map((bucket) => (
                    <div
                      key={bucket.domain}
                      className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-900">
                          {bucket.label}
                        </h3>
                        <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                          TB {bucket.averageProficiency}%
                        </span>
                      </div>

                      {bucket.skills.length === 0 ? (
                        <p className="mt-2 text-xs text-slate-500">
                          Chưa có kỹ năng trong miền này.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2.5">
                          {bucket.skills.map((skill) => (
                            <li key={skill.id} className="space-y-1">
                              <div className="flex items-start justify-between gap-2 text-xs">
                                <span className="font-semibold text-slate-800">
                                  {skill.name}
                                </span>
                                <span className="shrink-0 font-bold text-blue-700">
                                  {skill.proficiency}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                  className="h-full rounded-full bg-blue-700"
                                  style={{ width: `${skill.proficiency}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                                <span>
                                  {SKILL_CATEGORY_LABELS[skill.category]}
                                </span>
                                {isSafePublicHref(skill.evidenceUrl) && (
                                  <a
                                    href={skill.evidenceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-blue-700 hover:underline"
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

            {/* M4: Dự án & Sản phẩm */}
            <section
              id="m4"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M4
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Dự án &amp; Sản phẩm tiêu biểu
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {projects.length} dự án công khai
                </span>
              </div>

              {projects.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Chưa có dự án nào được công khai.
                </p>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {projects.map((proj) => (
                    <article
                      key={proj.id}
                      className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-5"
                    >
                      <div className="space-y-3">
                        {isSafePublicHref(proj.thumbnailUrl) && (
                          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <Image
                              src={proj.thumbnailUrl}
                              alt={`Ảnh minh họa dự án ${proj.title}`}
                              width={800}
                              height={450}
                              unoptimized
                              className="h-44 w-full object-cover"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900">
                            {proj.title}
                          </h3>
                          {proj.featured && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                              NỔI BẬT
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-700">
                          <strong className="text-slate-900">Vai trò:</strong>{" "}
                          {proj.role}
                        </p>

                        <p className="text-xs leading-relaxed text-slate-700">
                          <strong className="text-slate-900">Vấn đề:</strong>{" "}
                          {proj.problem}
                        </p>

                        <div>
                          <p className="text-xs font-bold text-slate-900">
                            Công cụ:
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {proj.tools.map((tool) => (
                              <span
                                key={tool}
                                className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>

                        <p className="text-xs leading-relaxed text-slate-700">
                          <strong className="text-slate-900">Kết quả:</strong>{" "}
                          {proj.result}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2.5 border-t border-slate-200 pt-3 text-xs font-semibold">
                        {isSafePublicHref(proj.repoUrl) && (
                          <a
                            href={proj.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-800 hover:bg-blue-100"
                          >
                            Mã nguồn (Repo) ↗
                          </a>
                        )}
                        {isSafePublicHref(proj.demoUrl) && (
                          <a
                            href={proj.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800 hover:bg-emerald-100"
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
                              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-700 hover:bg-slate-100"
                            >
                              Minh chứng {idx + 1} ↗
                            </a>
                          ))}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* M5: Thành tích & Chứng chỉ xác thực SHA-256 + QR */}
            <section
              id="m5"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M5
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Thành tích &amp; Chứng chỉ xác thực SHA-256
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  Quét mã QR hoặc bấm kiểm chứng công khai
                </span>
              </div>

              {certificates.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Chưa có chứng chỉ nào được công khai.
                </p>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {certificates.map((cert) => (
                    <article
                      key={cert.id}
                      className="flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/40 p-5 sm:flex-row"
                    >
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {cert.isAuthenticVerified ? (
                            <span className="inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                              ✓ Đã xác thực
                            </span>
                          ) : cert.status === "VERIFIED" &&
                            !cert.integrityValid ? (
                            <span className="inline-flex items-center rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-800">
                              Sai lệch hash
                            </span>
                          ) : cert.status === "PENDING" ? (
                            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              Chờ xác thực
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-800">
                              Từ chối
                            </span>
                          )}
                          <span className="text-xs text-slate-500">
                            Cấp ngày {cert.issueDate}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                          {cert.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Đơn vị cấp: <strong>{cert.issuer}</strong>
                        </p>
                        {cert.credentialCode && (
                          <p className="break-all text-xs text-slate-600">
                            Mã chứng chỉ: <code>{cert.credentialCode}</code>
                          </p>
                        )}
                        <p
                          title={cert.contentSha256}
                          className="break-all font-mono text-[11px] text-slate-500"
                        >
                          SHA-256: {cert.contentSha256.slice(0, 16)}…
                          {cert.contentSha256.slice(-8)}
                        </p>

                        {cert.isAuthenticVerified && cert.verifierName && (
                          <p className="text-[11px] text-emerald-800">
                            Xác thực bởi <strong>{cert.verifierName}</strong> (
                            {formatDateVi(cert.verifiedAt)})
                          </p>
                        )}

                        <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold">
                          <Link
                            href={cert.verifyPath}
                            className="rounded text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                          >
                            Kiểm chứng SHA-256 →
                          </Link>
                          {isSafePublicHref(cert.credentialUrl) && (
                            <a
                              href={cert.credentialUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded text-slate-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                            >
                              Nguồn gốc ↗
                            </a>
                          )}
                          {isSafePublicHref(cert.evidenceFileUrl) && (
                            <a
                              href={cert.evidenceFileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded text-emerald-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                            >
                              Tệp minh chứng ↗
                            </a>
                          )}
                        </div>
                      </div>

                      <Link
                        href={cert.verifyPath}
                        title={`Mở trang xác thực cho ${cert.title}`}
                        className="flex shrink-0 flex-col items-center justify-center self-start rounded-xl border border-slate-200 bg-white p-2.5 transition hover:border-blue-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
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
                        <span className="mt-1 text-[10px] font-semibold text-slate-600">
                          Quét QR đối chiếu
                        </span>
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {/* M6: Hoạt động & Kinh nghiệm theo năm */}
            <section
              id="m6"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M6
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Hoạt động &amp; Kinh nghiệm theo năm
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {activities.length} hoạt động
                </span>
              </div>

              {groupedActivities.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Chưa có hoạt động nào được công khai.
                </p>
              ) : (
                <div className="mt-5 space-y-6">
                  {groupedActivities.map((group) => (
                    <div key={group.year} className="space-y-3">
                      <h3 className="inline-flex rounded-lg bg-slate-900 px-3 py-1 text-xs font-bold text-white">
                        Năm {group.year}
                      </h3>
                      <div className="grid gap-3 md:grid-cols-2">
                        {group.items.map((act) => (
                          <div
                            key={act.id}
                            className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/40 p-4"
                          >
                            <div className="flex flex-wrap items-center gap-2 text-[11px]">
                              <span className="rounded bg-blue-50 px-2 py-0.5 font-semibold text-blue-800">
                                {ACTIVITY_TYPE_LABELS[act.activityType]}
                              </span>
                              <span className="text-slate-500">
                                {act.periodLabel}
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-sm font-bold text-slate-900">
                              {act.title}
                            </h4>
                            <p className="text-xs font-medium text-slate-600">
                              {act.organization}
                            </p>
                            {act.description && (
                              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                {act.description}
                              </p>
                            )}
                            {isSafePublicHref(act.evidenceUrl) && (
                              <div className="mt-2">
                                <a
                                  href={act.evidenceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-blue-700 hover:underline"
                                >
                                  Xem minh chứng ↗
                                </a>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* M7: Blog & Chia sẻ kỹ thuật */}
            <section
              id="m7"
              className="scroll-mt-20 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    M7
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-slate-900">
                    Blog &amp; Nhật ký học tập
                  </h2>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {posts.length} bài viết đã xuất bản
                </span>
              </div>

              {posts.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Chưa có bài viết nào được xuất bản.
                </p>
              ) : (
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  {posts.map((post) => (
                    <article
                      key={post.id}
                      className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-5"
                    >
                      <div className="space-y-2.5">
                        {isSafePublicHref(post.coverUrl) && (
                          <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <Image
                              src={post.coverUrl}
                              alt={`Ảnh bìa bài viết ${post.title}`}
                              width={800}
                              height={420}
                              unoptimized
                              className="h-40 w-full object-cover"
                            />
                          </div>
                        )}

                        <p className="text-xs text-slate-500">
                          {formatDateVi(post.publishedAt ?? post.createdAt)}
                        </p>
                        <h3 className="text-base font-bold text-slate-900">
                          <Link
                            href={`/blog/${post.slug}`}
                            className="hover:text-blue-700 hover:underline"
                          >
                            {post.title}
                          </Link>
                        </h3>
                        {post.excerpt && (
                          <p className="text-xs leading-relaxed text-slate-700">
                            {post.excerpt}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                        <div className="flex flex-wrap gap-1.5">
                          {post.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                        <Link
                          href={`/blog/${post.slug}`}
                          className="text-xs font-semibold text-blue-700 hover:underline"
                        >
                          Đọc bài viết →
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="border-t border-slate-200 pt-6 text-xs text-slate-500">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>
              e-Portfolio 2026 (Bảng A) · <strong>ngminhtue.id.vn</strong> ·
              Dữ liệu đọc trực tiếp từ PostgreSQL.
            </p>
            <div className="flex flex-wrap gap-4 font-semibold text-slate-700">
              <Link href="/admin" className="hover:text-blue-700">
                Quản trị Admin
              </Link>
              <Link href="/verifier" className="hover:text-emerald-700">
                Cổng Verifier
              </Link>
              <Link href="/api/portfolio" className="hover:text-blue-700">
                API /api/portfolio
              </Link>
              <Link href="/api/health" className="hover:text-blue-700">
                /api/health
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
