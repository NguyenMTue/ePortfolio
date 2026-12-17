"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  VERIFICATION_ACTION_LABELS,
  VERIFICATION_STATUS_META,
  type CertificateRecord,
  type VerificationStatus,
} from "@/components/admin/types";

interface VerifierWorkspaceProps {
  initialConnected: boolean;
  sessionEmail: string;
  sessionFullName: string;
}

type StatusFilter = VerificationStatus | "ALL";

type VerifierCertificateItem = CertificateRecord & {
  integrityValid?: boolean;
};

interface QueueCounts {
  pending: number;
  verified: number;
  rejected: number;
  total: number;
}

interface BannerNotice {
  type: "success" | "error" | "warning";
  message: string;
}

function isSafeHref(url: string | null | undefined): url is string {
  if (!url) {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return true;
  }
  return /^https?:\/\//i.test(trimmed);
}

function formatDateVi(iso: string | null | undefined): string {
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

export function VerifierWorkspace({
  initialConnected,
  sessionEmail,
  sessionFullName,
}: VerifierWorkspaceProps) {
  const router = useRouter();
  const [items, setItems] = useState<VerifierCertificateItem[]>([]);
  const [counts, setCounts] = useState<QueueCounts>({
    pending: 0,
    verified: 0,
    rejected: 0,
    total: 0,
  });
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("PENDING");
  const [isLoading, setIsLoading] = useState(initialConnected);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [noteErrorsById, setNoteErrorsById] = useState<Record<string, string>>(
    {},
  );
  const [banner, setBanner] = useState<BannerNotice | null>(null);

  const reloadQueue = useCallback(async () => {
    if (!initialConnected) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/verifier/certificates?status=ALL", {
        cache: "no-store",
      });
      const payload = (await response.json()) as {
        data?: VerifierCertificateItem[];
        counts?: QueueCounts;
        error?: string;
      };

      if (!response.ok || !payload.data) {
        throw new Error(
          payload.error ?? "Không thể tải danh sách minh chứng M5.",
        );
      }

      setItems(payload.data);
      if (payload.counts) {
        setCounts(payload.counts);
      }
    } catch (error) {
      setBanner({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Không thể kết nối tới API xác thực.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [initialConnected]);

  useEffect(() => {
    void reloadQueue();
  }, [reloadQueue]);

  async function handleReview(
    cert: VerifierCertificateItem,
    decision: "VERIFIED" | "REJECTED",
  ) {
    const rawNote = notesById[cert.id] ?? "";
    const trimmedNote = rawNote.trim();

    if (decision === "REJECTED" && !trimmedNote) {
      setNoteErrorsById((prev) => ({
        ...prev,
        [cert.id]: "Vui lòng nhập lý do từ chối trước khi bấm REJECTED.",
      }));
      return;
    }

    setNoteErrorsById((prev) => {
      const next = { ...prev };
      delete next[cert.id];
      return next;
    });
    setBanner(null);
    setSubmittingId(cert.id);

    try {
      const response = await fetch(
        `/api/verifier/certificates/${cert.id}/review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decision,
            note: trimmedNote || null,
            expectedContentSha256: cert.contentSha256,
          }),
        },
      );

      const payload = (await response.json()) as {
        data?: VerifierCertificateItem;
        message?: string;
        error?: string;
      };

      if (response.status === 409) {
        await reloadQueue();
        router.refresh();
        setBanner({
          type: "warning",
          message:
            payload.error ??
            "Minh chứng đã thay đổi hoặc sai lệch SHA-256. Danh sách đã được làm mới.",
        });
        return;
      }

      if (!response.ok) {
        throw new Error(payload.error ?? "Không thể cập nhật trạng thái M5.");
      }

      setNotesById((prev) => {
        const next = { ...prev };
        delete next[cert.id];
        return next;
      });
      await reloadQueue();
      router.refresh();

      setBanner({
        type: "success",
        message:
          payload.message ??
          (decision === "VERIFIED"
            ? "Đã xác thực minh chứng và khóa mã SHA-256."
            : "Đã từ chối minh chứng."),
      });
    } catch (error) {
      setBanner({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Lỗi xử lý yêu cầu xác thực.",
      });
    } finally {
      setSubmittingId(null);
    }
  }

  const filteredItems =
    activeFilter === "ALL"
      ? items
      : items.filter((item) => item.status === activeFilter);

  const filterTabs: Array<{
    id: StatusFilter;
    label: string;
    count: number;
  }> = [
    { id: "PENDING", label: "Chờ duyệt (PENDING)", count: counts.pending },
    { id: "VERIFIED", label: "Đã xác thực (VERIFIED)", count: counts.verified },
    { id: "REJECTED", label: "Từ chối (REJECTED)", count: counts.rejected },
    { id: "ALL", label: "Tất cả", count: counts.total },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Session Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Phiên người xác thực hiện tại
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Tài khoản: <strong>{sessionFullName}</strong> ({sessionEmail}) ·
              Quyền: <code>VERIFIER</code> (chỉ được đối chiếu &amp; duyệt M5,
              không chỉnh sửa dữ liệu M1–M7).
            </p>
            <p className="mt-1 text-xs text-slate-600">
              Trạng thái DB:{" "}
              <strong
                className={
                  initialConnected ? "text-emerald-700" : "text-amber-700"
                }
              >
                {initialConnected
                  ? "Đã kết nối PostgreSQL"
                  : "Chưa cấu hình / Chưa kết nối DB"}
              </strong>
            </p>
          </div>

          <button
            type="button"
            disabled={!initialConnected || isLoading}
            onClick={() => void reloadQueue()}
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
          >
            {isLoading ? "Đang tải..." : "Làm mới hàng chờ"}
          </button>
        </div>
      </section>

      {!initialConnected && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          Chưa phát hiện kết nối PostgreSQL (<code>DATABASE_URL</code>). Vui
          lòng cấu hình biến môi trường <code>DATABASE_URL</code> và chạy
          migration/trigger/seed để đối chiếu minh chứng M5.
        </div>
      )}

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
            banner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : banner.type === "warning"
                ? "border-amber-300 bg-amber-50 text-amber-950"
                : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="shrink-0 font-bold opacity-70 hover:opacity-100"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3 Status Summary Cards */}
      <section className="grid gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => setActiveFilter("PENDING")}
          className={`rounded-xl border p-4 text-left transition ${
            activeFilter === "PENDING"
              ? "border-amber-400 bg-amber-50 ring-2 ring-amber-400/30"
              : "border-amber-200 bg-amber-50/70 hover:bg-amber-50"
          }`}
        >
          <p className="text-xs font-bold text-amber-800">
            CHỜ DUYỆT (PENDING)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {initialConnected ? counts.pending : "—"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter("VERIFIED")}
          className={`rounded-xl border p-4 text-left transition ${
            activeFilter === "VERIFIED"
              ? "border-emerald-400 bg-emerald-50 ring-2 ring-emerald-400/30"
              : "border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50"
          }`}
        >
          <p className="text-xs font-bold text-emerald-800">
            ĐÃ XÁC THỰC (VERIFIED)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {initialConnected ? counts.verified : "—"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter("REJECTED")}
          className={`rounded-xl border p-4 text-left transition ${
            activeFilter === "REJECTED"
              ? "border-rose-400 bg-rose-50 ring-2 ring-rose-400/30"
              : "border-rose-200 bg-rose-50/70 hover:bg-rose-50"
          }`}
        >
          <p className="text-xs font-bold text-rose-800">
            TỪ CHỐI (REJECTED)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {initialConnected ? counts.rejected : "—"}
          </p>
        </button>
      </section>

      {/* Filter Tabs */}
      <nav
        aria-label="Lọc minh chứng theo trạng thái"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2.5"
      >
        {filterTabs.map((tab) => {
          const isActive = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-emerald-700 text-white"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Certificate Review Queue */}
      <section className="space-y-4">
        {initialConnected && isLoading && items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            Đang tải danh sách minh chứng M5...
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            {initialConnected
              ? "Không có minh chứng nào trong mục đang chọn."
              : "Chưa kết nối CSDL nên chưa thể tải danh sách minh chứng."}
          </div>
        ) : (
          filteredItems.map((cert) => {
            const statusMeta = VERIFICATION_STATUS_META[cert.status];
            const isIntegrityOk = cert.integrityValid !== false;
            const isBusy = submittingId === cert.id;
            const noteValue = notesById[cert.id] ?? "";
            const noteError = noteErrorsById[cert.id];

            return (
              <article
                key={cert.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                      >
                        {statusMeta.label}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                          isIntegrityOk
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border-rose-300 bg-rose-50 text-rose-800"
                        }`}
                      >
                        {isIntegrityOk
                          ? "SHA-256 hợp lệ"
                          : "Cảnh báo: Sai lệch hash"}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {cert.isPublished ? "Công khai" : "Đang ẩn"}
                      </span>
                    </div>

                    <h3 className="mt-2 text-base font-bold text-slate-900">
                      {cert.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Đơn vị cấp: <strong>{cert.issuer}</strong> · Ngày cấp:{" "}
                      <strong>{cert.issueDate.slice(0, 10)}</strong>
                      {cert.credentialCode && (
                        <>
                          {" "}
                          · Mã chứng chỉ: <code>{cert.credentialCode}</code>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Reference Links */}
                <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                  {isSafeHref(cert.credentialUrl) ? (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-800 hover:bg-blue-100"
                    >
                      Đối chiếu link chính thức ↗
                    </a>
                  ) : (
                    <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-500">
                      Không có link đối chiếu ngoài
                    </span>
                  )}

                  {isSafeHref(cert.evidenceFileUrl) ? (
                    <a
                      href={cert.evidenceFileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800 hover:bg-emerald-100"
                    >
                      Mở tệp minh chứng gốc ↗
                    </a>
                  ) : (
                    <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-500">
                      Chưa đính kèm tệp minh chứng
                    </span>
                  )}
                </div>

                {/* SHA-256 Fingerprints & Verification Info */}
                <div className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
                  <p className="break-all">
                    <strong>content_sha256:</strong>{" "}
                    <code className="font-mono">{cert.contentSha256}</code>
                  </p>
                  {cert.evidenceFileSha256 && (
                    <p className="break-all">
                      <strong>evidence_file_sha256:</strong>{" "}
                      <code className="font-mono">
                        {cert.evidenceFileSha256}
                      </code>
                    </p>
                  )}
                  {cert.verifiedSha256 && (
                    <p className="break-all">
                      <strong>verified_sha256 (đã khóa):</strong>{" "}
                      <code className="font-mono text-emerald-700">
                        {cert.verifiedSha256}
                      </code>
                    </p>
                  )}
                  {cert.verifiedBy && (
                    <p>
                      <strong>Người xử lý gần nhất:</strong>{" "}
                      {cert.verifiedBy.fullName} ({cert.verifiedBy.email}) ·{" "}
                      {formatDateVi(cert.verifiedAt)}
                    </p>
                  )}
                  {cert.verifierNote && (
                    <p>
                      <strong>Ghi chú hiện tại:</strong> {cert.verifierNote}
                    </p>
                  )}
                </div>

                {/* Verification Logs */}
                {cert.verificationLogs && cert.verificationLogs.length > 0 && (
                  <details className="mt-3 rounded-lg border border-slate-200 px-3 py-2 text-[11px]">
                    <summary className="cursor-pointer font-semibold text-slate-700">
                      Lịch sử xác thực ({cert.verificationLogs.length} bản ghi
                      gần nhất)
                    </summary>
                    <ul className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                      {cert.verificationLogs.map((log) => (
                        <li key={log.id} className="text-slate-600">
                          <span className="font-semibold text-slate-800">
                            {VERIFICATION_ACTION_LABELS[log.action]}
                          </span>{" "}
                          · {formatDateVi(log.createdAt)}
                          {log.actor &&
                            ` · ${log.actor.fullName} (${log.actor.role})`}
                          {log.note && ` — ${log.note}`}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}

                {/* Review Actions */}
                <div className="mt-4 border-t border-slate-100 pt-4">
                  {cert.status === "VERIFIED" ? (
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-emerald-800">
                        Minh chứng này đã được xác thực và khóa mã SHA-256. Nếu
                        phát hiện sai sót sau duyệt, bạn có thể thu hồi bên
                        dưới.
                      </p>
                      <details className="rounded-lg border border-rose-200 bg-rose-50/40 p-3">
                        <summary className="cursor-pointer text-xs font-semibold text-rose-800">
                          Thu hồi / Chuyển sang REJECTED
                        </summary>
                        <div className="mt-3 space-y-2.5">
                          <div>
                            <label
                              htmlFor={`note-${cert.id}`}
                              className="block text-xs font-semibold text-slate-700"
                            >
                              Lý do thu hồi / từ chối (bắt buộc) *
                            </label>
                            <textarea
                              id={`note-${cert.id}`}
                              rows={2}
                              disabled={isBusy}
                              value={noteValue}
                              onChange={(e) =>
                                setNotesById((prev) => ({
                                  ...prev,
                                  [cert.id]: e.target.value,
                                }))
                              }
                              placeholder="Ví dụ: Link đối chiếu không còn hiệu lực hoặc sai tên người sở hữu..."
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/20"
                            />
                            {noteError && (
                              <p
                                role="alert"
                                className="mt-1 text-xs font-medium text-rose-700"
                              >
                                {noteError}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            disabled={isBusy || !isIntegrityOk}
                            onClick={() => void handleReview(cert, "REJECTED")}
                            className="rounded-lg bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-60"
                          >
                            {isBusy
                              ? "Đang xử lý..."
                              : "Xác nhận chuyển sang REJECTED"}
                          </button>
                        </div>
                      </details>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`note-${cert.id}`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Ghi chú đối chiếu (tùy chọn khi duyệt, bắt buộc nếu từ
                          chối)
                        </label>
                        <textarea
                          id={`note-${cert.id}`}
                          rows={2}
                          disabled={isBusy}
                          value={noteValue}
                          onChange={(e) =>
                            setNotesById((prev) => ({
                              ...prev,
                              [cert.id]: e.target.value,
                            }))
                          }
                          placeholder="Ghi chú kết quả đối chiếu link/file gốc..."
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        />
                        {noteError && (
                          <p
                            role="alert"
                            className="mt-1 text-xs font-medium text-rose-700"
                          >
                            {noteError}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy || !isIntegrityOk}
                          onClick={() => void handleReview(cert, "VERIFIED")}
                          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy
                            ? "Đang xử lý..."
                            : "Duyệt hợp lệ (VERIFIED)"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || !isIntegrityOk}
                          onClick={() => void handleReview(cert, "REJECTED")}
                          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          Từ chối (REJECTED)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
