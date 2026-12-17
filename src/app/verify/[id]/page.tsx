import Link from "next/link";
import { notFound } from "next/navigation";
import { VERIFICATION_ACTION_LABELS } from "@/components/admin/types";
import { PublicHeader } from "@/components/portfolio/PublicHeader";
import {
  getPublicCertificateById,
  isSafePublicHref,
} from "@/lib/portfolio-data";

export const dynamic = "force-dynamic";

function formatDateTimeVi(iso: string | null | undefined): string {
  if (!iso) {
    return "—";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.slice(0, 10);
  }
  return date.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { dbState, certificate } = await getPublicCertificateById(id);

  if (dbState === "connected" && !certificate) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <PublicHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex max-w-4xl flex-col gap-6 overflow-x-hidden px-4 py-8 focus:outline-none sm:px-6"
      >
        <div>
          <Link
            href="/#m5"
            className="inline-flex items-center rounded-md text-xs font-semibold text-blue-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            ← Quay lại Dashboard công khai (M5)
          </Link>
        </div>

        {dbState !== "connected" || !certificate ? (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h1 className="text-lg font-bold text-amber-950">
              Chưa thể đối chiếu chứng chỉ lúc này
            </h1>
            <p className="mt-2 text-sm text-amber-900">
              Hệ thống chưa kết nối cơ sở dữ liệu PostgreSQL (<code>DATABASE_URL</code>
              ). Vui lòng quay lại sau hoặc kiểm tra trạng thái tại{" "}
              <Link href="/api/health" className="font-semibold underline">
                /api/health
              </Link>
              .
            </p>
          </section>
        ) : (
          <>
            {/* Status & SHA-256 Integrity Banner */}
            <section
              className={`rounded-2xl border p-5 ${
                certificate.isAuthenticVerified
                  ? "border-emerald-200 bg-emerald-50"
                  : certificate.status === "VERIFIED" && !certificate.integrityValid
                    ? "border-rose-300 bg-rose-50"
                    : certificate.status === "PENDING"
                      ? "border-amber-200 bg-amber-50"
                      : "border-rose-200 bg-rose-50"
              }`}
            >
              <p className="text-xs font-bold uppercase tracking-wider">
                {certificate.isAuthenticVerified
                  ? "ĐÃ XÁC THỰC & TOÀN VẸN SHA-256"
                  : certificate.status === "VERIFIED" &&
                      !certificate.integrityValid
                    ? "CẢNH BÁO SAI LỆCH HASH"
                    : certificate.status === "PENDING"
                      ? "ĐANG CHỜ XÁC THỰC (PENDING)"
                      : "ĐÃ TỪ CHỐI (REJECTED)"}
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900 sm:text-2xl">
                {certificate.title}
              </h1>
              <p className="mt-1 text-sm text-slate-700">
                Đơn vị cấp: <strong>{certificate.issuer}</strong> · Ngày cấp:{" "}
                <strong>{certificate.issueDate}</strong>
                {certificate.credentialCode && (
                  <>
                    {" "}
                    · Mã: <code>{certificate.credentialCode}</code>
                  </>
                )}
              </p>
            </section>

            {/* Core Info + QR Code */}
            <section className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-[1fr_auto]">
              <div className="space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Thông tin đối chiếu gốc
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2.5 text-xs font-semibold">
                    {isSafePublicHref(certificate.credentialUrl) && (
                      <a
                        href={certificate.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-800 hover:bg-blue-100"
                      >
                        Mở link đối chiếu chính thức ↗
                      </a>
                    )}
                    {isSafePublicHref(certificate.evidenceFileUrl) && (
                      <a
                        href={certificate.evidenceFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800 hover:bg-emerald-100"
                      >
                        Mở tệp minh chứng gốc ↗
                      </a>
                    )}
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-700">
                  <p>
                    <strong>Người xác thực:</strong>{" "}
                    {certificate.verifierName ?? "Chưa có người duyệt"}
                  </p>
                  <p>
                    <strong>Thời điểm xác thực:</strong>{" "}
                    {formatDateTimeVi(certificate.verifiedAt)}
                  </p>
                  {certificate.verifierNote && (
                    <p>
                      <strong>Ghi chú xác thực:</strong>{" "}
                      {certificate.verifierNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4">
                <svg
                  viewBox={`-2 -2 ${certificate.qrSvg.size + 4} ${certificate.qrSvg.size + 4}`}
                  role="img"
                  aria-label={`Mã QR đối chiếu chứng chỉ ${certificate.title}`}
                  className="h-36 w-36 rounded-lg border border-slate-200 bg-white p-1"
                >
                  <rect
                    x={-2}
                    y={-2}
                    width={certificate.qrSvg.size + 4}
                    height={certificate.qrSvg.size + 4}
                    fill="#ffffff"
                  />
                  <path d={certificate.qrSvg.pathData} fill="#0f172a" />
                </svg>
                <p className="mt-2 max-w-[160px] break-all text-center text-[11px] text-slate-500">
                  {certificate.verifyUrl}
                </p>
              </div>
            </section>

            {/* SHA-256 Verification Breakdown */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">
                Kiểm chứng toàn vẹn mã băm SHA-256
              </h2>
              <div className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-800">
                <p className="break-all">
                  <strong>content_sha256 (lưu DB):</strong>{" "}
                  <code className="font-mono">{certificate.contentSha256}</code>
                </p>
                <p className="break-all">
                  <strong>recomputed_sha256 (tính lại trực tiếp):</strong>{" "}
                  <code className="font-mono">
                    {certificate.recomputedSha256}
                  </code>
                </p>
                <p className="break-all">
                  <strong>verified_sha256 (khóa khi duyệt):</strong>{" "}
                  <code className="font-mono">
                    {certificate.verifiedSha256 ?? "Chưa khóa"}
                  </code>
                </p>
                {certificate.evidenceFileSha256 && (
                  <p className="break-all">
                    <strong>evidence_file_sha256:</strong>{" "}
                    <code className="font-mono">
                      {certificate.evidenceFileSha256}
                    </code>
                  </p>
                )}
                <p className="pt-1 font-semibold">
                  Kết quả kiểm tra:{" "}
                  <span
                    className={
                      certificate.integrityValid
                        ? "text-emerald-700"
                        : "text-rose-700"
                    }
                  >
                    {certificate.integrityValid
                      ? "Khớp toàn vẹn (không bị chỉnh sửa trái phép)."
                      : "Phát hiện sai lệch giữa dữ liệu và mã băm đã khóa."}
                  </span>
                </p>
              </div>
            </section>

            {/* Audit Timeline */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-sm font-bold text-slate-900">
                Nhật ký xác thực công khai ({certificate.verificationLogs.length})
              </h2>
              {certificate.verificationLogs.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  Chưa có bản ghi nhật ký nào.
                </p>
              ) : (
                <ol className="mt-4 space-y-3 border-l-2 border-slate-200 pl-4">
                  {certificate.verificationLogs.map((log) => (
                    <li key={log.id} className="text-xs text-slate-700">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {VERIFICATION_ACTION_LABELS[log.action]}
                        </span>
                        <span className="text-slate-500">
                          · {formatDateTimeVi(log.createdAt)}
                        </span>
                        {log.actorName && (
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-700">
                            {log.actorName}
                            {log.actorRole ? ` (${log.actorRole})` : ""}
                          </span>
                        )}
                      </div>
                      {log.note && (
                        <p className="mt-1 text-slate-600">{log.note}</p>
                      )}
                      {log.newHash && (
                        <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500">
                          hash: {log.newHash}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
