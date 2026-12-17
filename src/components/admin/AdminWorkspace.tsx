"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { FileUploadField } from "./FileUploadField";
import {
  ACTIVITY_TYPE_LABELS,
  DIGITAL_DOMAIN_LABELS,
  DIGITAL_DOMAIN_ORDER,
  SKILL_CATEGORY_LABELS,
  VERIFICATION_ACTION_LABELS,
  VERIFICATION_STATUS_META,
  type ActivityRecord,
  type ActivityType,
  type AdminTabId,
  type CertificateRecord,
  type DigitalDomain,
  type EducationRecord,
  type PostRecord,
  type ProfileRecord,
  type ProjectRecord,
  type SkillCategory,
  type SkillRecord,
  type VerificationStatus,
} from "./types";

interface AdminWorkspaceProps {
  initialConnected: boolean;
  sessionEmail: string;
  sessionFullName: string;
}

interface BannerNotice {
  type: "success" | "error" | "warning";
  message: string;
}

interface DemoCountsResponse {
  ok?: boolean;
  message?: string;
  counts?: {
    profile: number;
    educations: number;
    skills: number;
    projects: number;
    certificates: number;
    activities: number;
    posts: number;
  };
}

const INPUT_CLASS =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100";

const LABEL_CLASS = "block text-xs font-semibold text-slate-700";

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
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso.slice(0, 10);
  }
  return d.toLocaleString("vi-VN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? `Lỗi máy chủ (HTTP ${response.status}).`);
  }
  return payload;
}

function ConfirmDeleteButton({
  isDeleting,
  disabled,
  onConfirm,
}: {
  isDeleting: boolean;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button
        type="button"
        disabled={disabled || isDeleting}
        onClick={() => setConfirming(true)}
        className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
      >
        Xóa
      </button>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={disabled || isDeleting}
        onClick={() => {
          setConfirming(false);
          onConfirm();
        }}
        className="rounded-md bg-rose-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
      >
        {isDeleting ? "Đang xóa..." : "Xác nhận xóa"}
      </button>
      <button
        type="button"
        disabled={isDeleting}
        onClick={() => setConfirming(false)}
        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
      >
        Hủy
      </button>
    </div>
  );
}

function SectionCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="mb-4 border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

export function AdminWorkspace({
  initialConnected,
  sessionEmail,
  sessionFullName,
}: AdminWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTabId>("profile");
  const [banner, setBanner] = useState<BannerNotice | null>(null);
  const [isLoadingAll, setIsLoadingAll] = useState(initialConnected);

  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [educations, setEducations] = useState<EducationRecord[]>([]);
  const [skills, setSkills] = useState<SkillRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const [posts, setPosts] = useState<PostRecord[]>([]);

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  const reloadAll = useCallback(async () => {
    if (!initialConnected) {
      setIsLoadingAll(false);
      return;
    }
    setIsLoadingAll(true);
    try {
      const [pRes, eRes, sRes, prRes, cRes, aRes, poRes] = await Promise.all([
        apiJson<{ data: ProfileRecord | null }>("/api/admin/profile"),
        apiJson<{ data: EducationRecord[] }>("/api/admin/educations"),
        apiJson<{ data: SkillRecord[] }>("/api/admin/skills"),
        apiJson<{ data: ProjectRecord[] }>("/api/admin/projects"),
        apiJson<{ data: CertificateRecord[] }>("/api/admin/certificates"),
        apiJson<{ data: ActivityRecord[] }>("/api/admin/activities"),
        apiJson<{ data: PostRecord[] }>("/api/admin/posts"),
      ]);
      setProfile(pRes.data);
      setEducations(eRes.data);
      setSkills(sRes.data);
      setProjects(prRes.data);
      setCertificates(cRes.data);
      setActivities(aRes.data);
      setPosts(poRes.data);
    } catch (error) {
      setBanner({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Không thể tải dữ liệu quản trị từ máy chủ.",
      });
    } finally {
      setIsLoadingAll(false);
    }
  }, [initialConnected]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  async function handleResetDemo() {
    setIsResettingDemo(true);
    setBanner(null);
    try {
      const res = await apiJson<DemoCountsResponse>("/api/admin/reset-demo", {
        method: "POST",
      });
      await reloadAll();
      router.refresh();
      setShowResetConfirm(false);
      const countsText = res.counts
        ? ` (M1: ${res.counts.profile}, M2: ${res.counts.educations}, M3: ${res.counts.skills}, M4: ${res.counts.projects}, M5: ${res.counts.certificates}, M6: ${res.counts.activities}, M7: ${res.counts.posts})`
        : "";
      setBanner({
        type: "success",
        message: `${res.message ?? "Đã khôi phục dữ liệu mẫu M1–M7."}${countsText}`,
      });
    } catch (error) {
      setBanner({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Không thể khôi phục dữ liệu demo.",
      });
    } finally {
      setIsResettingDemo(false);
    }
  }

  const tabs: Array<{ id: AdminTabId; code: string; label: string; count: number }> = [
    { id: "profile", code: "M1", label: "Hồ sơ", count: profile ? 1 : 0 },
    { id: "educations", code: "M2", label: "Học vấn", count: educations.length },
    { id: "skills", code: "M3", label: "Kỹ năng", count: skills.length },
    { id: "projects", code: "M4", label: "Dự án", count: projects.length },
    {
      id: "certificates",
      code: "M5",
      label: "Chứng chỉ",
      count: certificates.length,
    },
    { id: "activities", code: "M6", label: "Hoạt động", count: activities.length },
    { id: "posts", code: "M7", label: "Blog", count: posts.length },
  ];

  const isDisabled = !initialConnected;

  return (
    <div className="flex flex-col gap-5">
      {/* Session & Demo Reset Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Phiên quản trị &amp; Khôi phục dữ liệu mẫu
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Tài khoản: <strong>{sessionFullName}</strong> ({sessionEmail}) ·
              DB:{" "}
              <span
                className={
                  initialConnected
                    ? "font-semibold text-emerald-700"
                    : "font-semibold text-amber-700"
                }
              >
                {initialConnected
                  ? "Đã kết nối PostgreSQL"
                  : "Chưa cấu hình / Chưa kết nối DB"}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isDisabled || isLoadingAll}
              onClick={() => void reloadAll()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              {isLoadingAll ? "Đang tải..." : "Làm mới dữ liệu"}
            </button>
            <button
              type="button"
              disabled={isDisabled || isResettingDemo}
              onClick={() => setShowResetConfirm((prev) => !prev)}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
            >
              Khôi phục dữ liệu demo
            </button>
          </div>
        </div>

        {showResetConfirm && (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-300 bg-amber-50/80 p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-amber-950">
              Thao tác này sẽ ghi đè toàn bộ M1–M7 về dữ liệu mẫu từ CV (giữ
              nguyên bảng <code>users</code>). Bạn có chắc chắn muốn tiếp tục?
            </p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={isResettingDemo}
                onClick={() => void handleResetDemo()}
                className="rounded-md bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {isResettingDemo ? "Đang khôi phục..." : "Xác nhận khôi phục"}
              </button>
              <button
                type="button"
                disabled={isResettingDemo}
                onClick={() => setShowResetConfirm(false)}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </section>

      {!initialConnected && (
        <div
          role="alert"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900"
        >
          Chưa phát hiện kết nối PostgreSQL (<code>DATABASE_URL</code>). Vui
          lòng cấu hình biến môi trường <code>DATABASE_URL</code> và chạy
          migration/seed để sử dụng đầy đủ các biểu mẫu CRUD M1–M7.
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

      {/* Navigation Tabs */}
      <nav
        aria-label="Quản trị các mục M1 đến M7"
        className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2.5"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                isActive
                  ? "bg-blue-700 text-white shadow-xs"
                  : "bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-blue-900/60 text-white"
                    : "bg-slate-200 text-slate-800"
                }`}
              >
                {tab.code}
              </span>
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 text-slate-700"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Active Module Panel */}
      {activeTab === "profile" && (
        <ProfilePanel
          profile={profile}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "educations" && (
        <EducationsPanel
          items={educations}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "skills" && (
        <SkillsPanel
          items={skills}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "projects" && (
        <ProjectsPanel
          items={projects}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "certificates" && (
        <CertificatesPanel
          items={certificates}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "activities" && (
        <ActivitiesPanel
          items={activities}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}

      {activeTab === "posts" && (
        <PostsPanel
          items={posts}
          disabled={isDisabled}
          onReload={reloadAll}
          onNotify={setBanner}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M1: Profile                                                                */
/* -------------------------------------------------------------------------- */

function ProfilePanel({
  profile,
  disabled,
  onReload,
  onNotify,
}: {
  profile: ProfileRecord | null;
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [major, setMajor] = useState("");
  const [cohort, setCohort] = useState("");
  const [university, setUniversity] = useState("");
  const [summary, setSummary] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [cvPdfUrl, setCvPdfUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setFullName(profile?.fullName ?? "");
    setHeadline(profile?.headline ?? "");
    setMajor(profile?.major ?? "");
    setCohort(profile?.cohort ?? "");
    setUniversity(profile?.university ?? "");
    setSummary(profile?.summary ?? "");
    setCareerGoal(profile?.careerGoal ?? "");
    setContactEmail(profile?.contactEmail ?? "");
    setAvatarUrl(profile?.avatarUrl ?? "");
    setCvPdfUrl(profile?.cvPdfUrl ?? "");
    setGithubUrl(profile?.githubUrl ?? "");
    setLinkedinUrl(profile?.linkedinUrl ?? "");
    setWebsiteUrl(profile?.websiteUrl ?? "");
  }, [profile]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSaving(true);

    try {
      await apiJson("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          headline,
          major,
          cohort,
          university,
          summary,
          careerGoal,
          contactEmail,
          avatarUrl,
          cvPdfUrl,
          githubUrl,
          linkedinUrl,
          websiteUrl,
        }),
      });
      await onReload();
      onNotify({ type: "success", message: "Đã lưu hồ sơ cá nhân (M1)." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Lưu M1 thất bại.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SectionCard
      title="M1 — Hồ sơ cá nhân & Định danh số"
      subtitle="Thông tin đầu trang Public Dashboard (không nhập số CCCD hay địa chỉ nhà chi tiết theo tiêu chí K13)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="m1-fullname" className={LABEL_CLASS}>
              Họ và tên *
            </label>
            <input
              id="m1-fullname"
              required
              disabled={disabled || isSaving}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m1-email" className={LABEL_CLASS}>
              Email liên hệ công khai *
            </label>
            <input
              id="m1-email"
              type="email"
              required
              disabled={disabled || isSaving}
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="m1-headline" className={LABEL_CLASS}>
              Tiêu đề nghề nghiệp (Headline) *
            </label>
            <input
              id="m1-headline"
              required
              disabled={disabled || isSaving}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m1-major" className={LABEL_CLASS}>
              Ngành học *
            </label>
            <input
              id="m1-major"
              required
              disabled={disabled || isSaving}
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m1-cohort" className={LABEL_CLASS}>
              Khóa / Niên khóa *
            </label>
            <input
              id="m1-cohort"
              required
              disabled={disabled || isSaving}
              value={cohort}
              onChange={(e) => setCohort(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="m1-university" className={LABEL_CLASS}>
              Trường đại học *
            </label>
            <input
              id="m1-university"
              required
              disabled={disabled || isSaving}
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="m1-summary" className={LABEL_CLASS}>
            Tóm tắt bản thân *
          </label>
          <textarea
            id="m1-summary"
            rows={3}
            required
            disabled={disabled || isSaving}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label htmlFor="m1-goal" className={LABEL_CLASS}>
            Mục tiêu nghề nghiệp *
          </label>
          <textarea
            id="m1-goal"
            rows={3}
            required
            disabled={disabled || isSaving}
            value={careerGoal}
            onChange={(e) => setCareerGoal(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FileUploadField
            label="Ảnh đại diện (PNG/JPG/WEBP)"
            category="avatar"
            accept="image/png,image/jpeg,image/webp"
            value={avatarUrl}
            onChangeUrl={setAvatarUrl}
            disabled={disabled || isSaving}
          />
          <FileUploadField
            label="File CV PDF (hiển thị nút tải CV trên Dashboard)"
            category="cv"
            accept="application/pdf"
            value={cvPdfUrl}
            onChangeUrl={setCvPdfUrl}
            disabled={disabled || isSaving}
            helperText="Chỉ chấp nhận tệp PDF thực tế (tối đa 10 MB)."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="m1-github" className={LABEL_CLASS}>
              GitHub URL
            </label>
            <input
              id="m1-github"
              disabled={disabled || isSaving}
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m1-linkedin" className={LABEL_CLASS}>
              LinkedIn URL
            </label>
            <input
              id="m1-linkedin"
              disabled={disabled || isSaving}
              value={linkedinUrl}
              onChange={(e) => setLinkedinUrl(e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="m1-website" className={LABEL_CLASS}>
              Website / Tên miền .id.vn
            </label>
            <input
              id="m1-website"
              disabled={disabled || isSaving}
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://ngminhtue.id.vn"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <span className="text-xs text-slate-500">
            Cập nhật lần cuối: {formatDateVi(profile?.updatedAt)}
          </span>
          <button
            type="submit"
            disabled={disabled || isSaving}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
          >
            {isSaving ? "Đang lưu..." : "Lưu hồ sơ M1"}
          </button>
        </div>
      </form>
    </SectionCard>
  );
}

/* -------------------------------------------------------------------------- */
/* M2: Educations                                                             */
/* -------------------------------------------------------------------------- */

function EducationsPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: EducationRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [school, setSchool] = useState("");
  const [major, setMajor] = useState("");
  const [cohort, setCohort] = useState("");
  const [periodLabel, setPeriodLabel] = useState("");
  const [gpa, setGpa] = useState("");
  const [highlights, setHighlights] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setSchool("");
    setMajor("");
    setCohort("");
    setPeriodLabel("");
    setGpa("");
    setHighlights("");
    setSortOrder(0);
    setIsPublished(true);
  }

  function startEdit(item: EducationRecord) {
    setEditingId(item.id);
    setSchool(item.school);
    setMajor(item.major);
    setCohort(item.cohort);
    setPeriodLabel(item.periodLabel);
    setGpa(item.gpa ?? "");
    setHighlights(item.highlights ?? "");
    setSortOrder(item.sortOrder);
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId
        ? `/api/admin/educations/${editingId}`
        : "/api/admin/educations";
      const method = editingId ? "PUT" : "POST";

      await apiJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          school,
          major,
          cohort,
          periodLabel,
          gpa,
          highlights,
          sortOrder,
          isPublished,
        }),
      });
      await onReload();
      resetForm();
      onNotify({
        type: "success",
        message: editingId
          ? "Đã cập nhật mốc học vấn (M2)."
          : "Đã thêm mốc học vấn mới (M2).",
      });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M2 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/educations/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa mốc học vấn." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M2.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật mốc học vấn" : "Thêm mốc học vấn (M2)"}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m2-school" className={LABEL_CLASS}>
                Tên trường / Cơ sở đào tạo *
              </label>
              <input
                id="m2-school"
                required
                disabled={disabled || isSubmitting}
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="m2-major" className={LABEL_CLASS}>
                Chuyên ngành *
              </label>
              <input
                id="m2-major"
                required
                disabled={disabled || isSubmitting}
                value={major}
                onChange={(e) => setMajor(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m2-cohort" className={LABEL_CLASS}>
                  Khóa học *
                </label>
                <input
                  id="m2-cohort"
                  required
                  disabled={disabled || isSubmitting}
                  value={cohort}
                  onChange={(e) => setCohort(e.target.value)}
                  placeholder="2023 – 2027"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m2-period" className={LABEL_CLASS}>
                  Thời gian học *
                </label>
                <input
                  id="m2-period"
                  required
                  disabled={disabled || isSubmitting}
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="09/2023 – Hiện tại"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m2-gpa" className={LABEL_CLASS}>
                  GPA (tùy chọn)
                </label>
                <input
                  id="m2-gpa"
                  disabled={disabled || isSubmitting}
                  value={gpa}
                  onChange={(e) => setGpa(e.target.value)}
                  placeholder="3.36 / 4.0"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m2-order" className={LABEL_CLASS}>
                  Thứ tự hiển thị
                </label>
                <input
                  id="m2-order"
                  type="number"
                  min={0}
                  max={9999}
                  disabled={disabled || isSubmitting}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <div>
              <label htmlFor="m2-highlights" className={LABEL_CLASS}>
                Học phần / Đồ án tiêu biểu
              </label>
              <textarea
                id="m2-highlights"
                rows={3}
                disabled={disabled || isSubmitting}
                value={highlights}
                onChange={(e) => setHighlights(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={disabled || isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Hiển thị công khai trên Dashboard
            </label>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Thêm học vấn"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Danh sách học vấn (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có mốc học vấn nào.</p>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {item.school}
                      </h3>
                      <p className="text-xs font-medium text-blue-700">
                        {item.major} · Khóa {item.cohort} ({item.periodLabel})
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          item.isPublished
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.isPublished ? "Công khai" : "Đang ẩn"}
                      </span>
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => startEdit(item)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Sửa
                      </button>
                      <ConfirmDeleteButton
                        disabled={disabled}
                        isDeleting={deletingId === item.id}
                        onConfirm={() => void handleDelete(item.id)}
                      />
                    </div>
                  </div>
                  {item.gpa && (
                    <p className="mt-1.5 text-xs text-slate-700">
                      GPA: <strong>{item.gpa}</strong> · Thứ tự: {item.sortOrder}
                    </p>
                  )}
                  {item.highlights && (
                    <p className="mt-1.5 text-xs text-slate-600">
                      {item.highlights}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M3: Skills (Grouped by 6 Digital Domains)                                  */
/* -------------------------------------------------------------------------- */

function SkillsPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: SkillRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("TECHNICAL");
  const [digitalDomain, setDigitalDomain] =
    useState<DigitalDomain>("DATA_LITERACY");
  const [proficiency, setProficiency] = useState(80);
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setName("");
    setCategory("TECHNICAL");
    setDigitalDomain("DATA_LITERACY");
    setProficiency(80);
    setEvidenceUrl("");
    setSortOrder(0);
    setIsPublished(true);
  }

  function startEdit(item: SkillRecord) {
    setEditingId(item.id);
    setName(item.name);
    setCategory(item.category);
    setDigitalDomain(item.digitalDomain);
    setProficiency(item.proficiency);
    setEvidenceUrl(item.evidenceUrl ?? "");
    setSortOrder(item.sortOrder);
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId ? `/api/admin/skills/${editingId}` : "/api/admin/skills";
      const method = editingId ? "PUT" : "POST";

      await apiJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          digitalDomain,
          proficiency,
          evidenceUrl,
          sortOrder,
          isPublished,
        }),
      });
      await onReload();
      resetForm();
      onNotify({
        type: "success",
        message: editingId
          ? "Đã cập nhật kỹ năng (M3)."
          : "Đã thêm kỹ năng mới (M3).",
      });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M3 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/skills/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa kỹ năng." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M3.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật kỹ năng" : "Thêm kỹ năng (M3)"}
          subtitle="Phân loại theo 6 miền năng lực số (TT 02/2025/TT-BGDĐT)."
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m3-name" className={LABEL_CLASS}>
                Tên kỹ năng / Công cụ *
              </label>
              <input
                id="m3-name"
                required
                disabled={disabled || isSubmitting}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m3-category" className={LABEL_CLASS}>
                  Nhóm kỹ năng
                </label>
                <select
                  id="m3-category"
                  disabled={disabled || isSubmitting}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className={INPUT_CLASS}
                >
                  {(Object.keys(SKILL_CATEGORY_LABELS) as SkillCategory[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {SKILL_CATEGORY_LABELS[key]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="m3-domain" className={LABEL_CLASS}>
                  Miền năng lực số
                </label>
                <select
                  id="m3-domain"
                  disabled={disabled || isSubmitting}
                  value={digitalDomain}
                  onChange={(e) =>
                    setDigitalDomain(e.target.value as DigitalDomain)
                  }
                  className={INPUT_CLASS}
                >
                  {DIGITAL_DOMAIN_ORDER.map((domain) => (
                    <option key={domain} value={domain}>
                      {DIGITAL_DOMAIN_LABELS[domain]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="m3-prof" className={LABEL_CLASS}>
                  Mức độ thành thạo (0–100%)
                </label>
                <span className="text-xs font-bold text-blue-700">
                  {proficiency}%
                </span>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  disabled={disabled || isSubmitting}
                  value={proficiency}
                  onChange={(e) => setProficiency(Number(e.target.value))}
                  className="flex-1 accent-blue-700"
                />
                <input
                  id="m3-prof"
                  type="number"
                  min={0}
                  max={100}
                  disabled={disabled || isSubmitting}
                  value={proficiency}
                  onChange={(e) =>
                    setProficiency(
                      Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                    )
                  }
                  className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="m3-evidence" className={LABEL_CLASS}>
                  Link minh chứng (Repo / Demo)
                </label>
                <input
                  id="m3-evidence"
                  disabled={disabled || isSubmitting}
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m3-order" className={LABEL_CLASS}>
                  Thứ tự
                </label>
                <input
                  id="m3-order"
                  type="number"
                  min={0}
                  max={9999}
                  disabled={disabled || isSubmitting}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={disabled || isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Hiển thị công khai trên Dashboard
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Thêm kỹ năng"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Kỹ năng theo 6 miền năng lực số (${items.length})`}>
          <div className="space-y-4">
            {DIGITAL_DOMAIN_ORDER.map((domain) => {
              const domainItems = items.filter(
                (item) => item.digitalDomain === domain,
              );
              return (
                <div
                  key={domain}
                  className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      {DIGITAL_DOMAIN_LABELS[domain]}
                    </h3>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {domainItems.length} mục
                    </span>
                  </div>

                  {domainItems.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Chưa có kỹ năng trong miền này.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {domainItems.map((skill) => (
                        <div
                          key={skill.id}
                          className="rounded-lg border border-slate-200 bg-white p-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900">
                                {skill.name}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-800">
                                  {SKILL_CATEGORY_LABELS[skill.category]}
                                </span>
                                <span>Thứ tự: {skill.sortOrder}</span>
                                {!skill.isPublished && (
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600">
                                    Đang ẩn
                                  </span>
                                )}
                                {isSafeHref(skill.evidenceUrl) && (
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
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={disabled}
                                onClick={() => startEdit(skill)}
                                className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                Sửa
                              </button>
                              <ConfirmDeleteButton
                                disabled={disabled}
                                isDeleting={deletingId === skill.id}
                                onConfirm={() => void handleDelete(skill.id)}
                              />
                            </div>
                          </div>

                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-blue-700"
                                style={{ width: `${skill.proficiency}%` }}
                              />
                            </div>
                            <span className="w-10 text-right text-xs font-bold text-slate-800">
                              {skill.proficiency}%
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M4: Projects                                                               */
/* -------------------------------------------------------------------------- */

function ProjectsPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: ProjectRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [role, setRole] = useState("");
  const [problem, setProblem] = useState("");
  const [toolsText, setToolsText] = useState("");
  const [result, setResult] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [evidenceUrlsText, setEvidenceUrlsText] = useState("");
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setRole("");
    setProblem("");
    setToolsText("");
    setResult("");
    setDemoUrl("");
    setRepoUrl("");
    setThumbnailUrl("");
    setEvidenceUrlsText("");
    setFeatured(false);
    setSortOrder(0);
    setIsPublished(true);
  }

  function startEdit(item: ProjectRecord) {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setRole(item.role);
    setProblem(item.problem);
    setToolsText(item.tools.join(", "));
    setResult(item.result);
    setDemoUrl(item.demoUrl ?? "");
    setRepoUrl(item.repoUrl ?? "");
    setThumbnailUrl(item.thumbnailUrl ?? "");
    setEvidenceUrlsText(item.evidenceUrls.join("\n"));
    setFeatured(item.featured);
    setSortOrder(item.sortOrder);
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId
        ? `/api/admin/projects/${editingId}`
        : "/api/admin/projects";
      const method = editingId ? "PUT" : "POST";

      await apiJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || null,
          role,
          problem,
          tools: toolsText,
          result,
          demoUrl,
          repoUrl,
          thumbnailUrl,
          evidenceUrls: evidenceUrlsText,
          featured,
          sortOrder,
          isPublished,
        }),
      });
      await onReload();
      resetForm();
      onNotify({
        type: "success",
        message: editingId
          ? "Đã cập nhật dự án (M4)."
          : "Đã thêm dự án mới (M4).",
      });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M4 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/projects/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa dự án." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M4.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật dự án" : "Thêm dự án (M4)"}
          subtitle="Cấu trúc chuẩn: Vấn đề → Vai trò → Công cụ → Kết quả → Minh chứng."
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m4-title" className={LABEL_CLASS}>
                Tên dự án *
              </label>
              <input
                id="m4-title"
                required
                disabled={disabled || isSubmitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m4-slug" className={LABEL_CLASS}>
                  Slug (tự tạo nếu để trống)
                </label>
                <input
                  id="m4-slug"
                  disabled={disabled || isSubmitting}
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="ai-travel-reseller"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m4-role" className={LABEL_CLASS}>
                  Vai trò *
                </label>
                <input
                  id="m4-role"
                  required
                  disabled={disabled || isSubmitting}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Backend Lead & PM"
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="m4-problem" className={LABEL_CLASS}>
                Vấn đề / Bài toán *
              </label>
              <textarea
                id="m4-problem"
                rows={2}
                required
                disabled={disabled || isSubmitting}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m4-tools" className={LABEL_CLASS}>
                Công cụ &amp; Công nghệ (phân cách bằng dấu phẩy) *
              </label>
              <input
                id="m4-tools"
                required
                disabled={disabled || isSubmitting}
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
                placeholder="Next.js, TypeScript, PostgreSQL, Docker"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m4-result" className={LABEL_CLASS}>
                Kết quả đạt được *
              </label>
              <textarea
                id="m4-result"
                rows={3}
                required
                disabled={disabled || isSubmitting}
                value={result}
                onChange={(e) => setResult(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m4-demo" className={LABEL_CLASS}>
                  Demo URL
                </label>
                <input
                  id="m4-demo"
                  disabled={disabled || isSubmitting}
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  placeholder="https://..."
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m4-repo" className={LABEL_CLASS}>
                  GitHub Repo URL
                </label>
                <input
                  id="m4-repo"
                  disabled={disabled || isSubmitting}
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <FileUploadField
              label="Ảnh thumbnail dự án (PNG/JPG/WEBP)"
              category="project"
              accept="image/png,image/jpeg,image/webp"
              value={thumbnailUrl}
              onChangeUrl={setThumbnailUrl}
              disabled={disabled || isSubmitting}
            />

            <div>
              <label htmlFor="m4-evidences" className={LABEL_CLASS}>
                Link minh chứng bổ sung (mỗi dòng 1 URL)
              </label>
              <textarea
                id="m4-evidences"
                rows={2}
                disabled={disabled || isSubmitting}
                value={evidenceUrlsText}
                onChange={(e) => setEvidenceUrlsText(e.target.value)}
                placeholder="https://github.com/..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <div className="w-24">
                <label htmlFor="m4-order" className={LABEL_CLASS}>
                  Thứ tự
                </label>
                <input
                  id="m4-order"
                  type="number"
                  min={0}
                  max={9999}
                  disabled={disabled || isSubmitting}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </div>
              <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={featured}
                  disabled={disabled || isSubmitting}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Nổi bật
              </label>
              <label className="mt-4 flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isPublished}
                  disabled={disabled || isSubmitting}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                Công khai
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Thêm dự án"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Danh sách dự án (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có dự án nào.</p>
          ) : (
            <div className="space-y-3">
              {items.map((proj) => (
                <div
                  key={proj.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">
                          {proj.title}
                        </h3>
                        {proj.featured && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            NỔI BẬT
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            proj.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {proj.isPublished ? "Công khai" : "Đang ẩn"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Vai trò: <strong>{proj.role}</strong> · Slug:{" "}
                        <code>{proj.slug}</code> · Thứ tự: {proj.sortOrder}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => startEdit(proj)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Sửa
                      </button>
                      <ConfirmDeleteButton
                        disabled={disabled}
                        isDeleting={deletingId === proj.id}
                        onConfirm={() => void handleDelete(proj.id)}
                      />
                    </div>
                  </div>

                  <p className="mt-2 text-xs text-slate-700">
                    <strong>Vấn đề:</strong> {proj.problem}
                  </p>
                  <p className="mt-1 text-xs text-slate-700">
                    <strong>Kết quả:</strong> {proj.result}
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {proj.tools.map((tool) => (
                      <span
                        key={tool}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {tool}
                      </span>
                    ))}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                    {isSafeHref(proj.repoUrl) && (
                      <a
                        href={proj.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        GitHub Repo ↗
                      </a>
                    )}
                    {isSafeHref(proj.demoUrl) && (
                      <a
                        href={proj.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 hover:underline"
                      >
                        Live Demo ↗
                      </a>
                    )}
                    {isSafeHref(proj.thumbnailUrl) && (
                      <a
                        href={proj.thumbnailUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-700 hover:underline"
                      >
                        Ảnh thumbnail ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M5: Certificates (Anti-Tamper SHA-256 + Verification Logs)                 */
/* -------------------------------------------------------------------------- */

function CertificatesPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: CertificateRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] =
    useState<VerificationStatus | null>(null);
  const [title, setTitle] = useState("");
  const [issuer, setIssuer] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [credentialCode, setCredentialCode] = useState("");
  const [credentialUrl, setCredentialUrl] = useState("");
  const [evidenceFileUrl, setEvidenceFileUrl] = useState("");
  const [evidenceFileSha256, setEvidenceFileSha256] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setEditingStatus(null);
    setTitle("");
    setIssuer("");
    setIssueDate("");
    setCredentialCode("");
    setCredentialUrl("");
    setEvidenceFileUrl("");
    setEvidenceFileSha256("");
    setIsPublished(true);
  }

  function startEdit(item: CertificateRecord) {
    setEditingId(item.id);
    setEditingStatus(item.status);
    setTitle(item.title);
    setIssuer(item.issuer);
    setIssueDate(item.issueDate.slice(0, 10));
    setCredentialCode(item.credentialCode ?? "");
    setCredentialUrl(item.credentialUrl ?? "");
    setEvidenceFileUrl(item.evidenceFileUrl ?? "");
    setEvidenceFileSha256(item.evidenceFileSha256 ?? "");
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId
        ? `/api/admin/certificates/${editingId}`
        : "/api/admin/certificates";
      const method = editingId ? "PUT" : "POST";

      const result = await apiJson<{
        data: CertificateRecord;
        resetToPending?: boolean;
      }>(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          issuer,
          issueDate,
          credentialCode,
          credentialUrl,
          evidenceFileUrl,
          evidenceFileSha256,
          isPublished,
        }),
      });

      await onReload();
      resetForm();

      if (result.resetToPending) {
        onNotify({
          type: "warning",
          message:
            "Đã lưu chỉnh sửa. Vì chứng chỉ từng ở trạng thái VERIFIED nên hệ thống đã tự động đưa về PENDING chờ Verifier xác thực lại.",
        });
      } else {
        onNotify({
          type: "success",
          message: editingId
            ? "Đã cập nhật chứng chỉ (M5) và tính lại mã SHA-256."
            : "Đã thêm chứng chỉ mới ở trạng thái PENDING (M5).",
        });
      }
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M5 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/certificates/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa chứng chỉ." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M5.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật chứng chỉ (M5)" : "Thêm chứng chỉ (M5)"}
          subtitle="Admin chỉ tạo/sửa dữ liệu ở trạng thái PENDING. Quyền duyệt VERIFIED thuộc về tài khoản VERIFIER."
        >
          {editingId && editingStatus === "VERIFIED" && (
            <div
              role="alert"
              className="mb-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950"
            >
              <strong>Cảnh báo chống làm giả:</strong> Chứng chỉ này đang ở
              trạng thái <code>VERIFIED</code>. Nếu bạn thay đổi tên, đơn vị cấp,
              ngày cấp, mã chứng chỉ, URL đối chiếu hoặc tệp minh chứng, hệ
              thống (và Trigger PostgreSQL) sẽ tự động đặt lại trạng thái về{" "}
              <code>PENDING</code> và yêu cầu Verifier duyệt lại.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m5-title" className={LABEL_CLASS}>
                Tên chứng chỉ / Thành tích *
              </label>
              <input
                id="m5-title"
                required
                disabled={disabled || isSubmitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m5-issuer" className={LABEL_CLASS}>
                Đơn vị cấp *
              </label>
              <input
                id="m5-issuer"
                required
                disabled={disabled || isSubmitting}
                value={issuer}
                onChange={(e) => setIssuer(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m5-date" className={LABEL_CLASS}>
                  Ngày cấp (YYYY-MM-DD) *
                </label>
                <input
                  id="m5-date"
                  type="date"
                  required
                  disabled={disabled || isSubmitting}
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m5-code" className={LABEL_CLASS}>
                  Mã chứng chỉ (Credential ID)
                </label>
                <input
                  id="m5-code"
                  disabled={disabled || isSubmitting}
                  value={credentialCode}
                  onChange={(e) => setCredentialCode(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="m5-url" className={LABEL_CLASS}>
                Link đối chiếu chính thức (Credential URL)
              </label>
              <input
                id="m5-url"
                disabled={disabled || isSubmitting}
                value={credentialUrl}
                onChange={(e) => setCredentialUrl(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>

            <FileUploadField
              label="Tệp minh chứng gốc (PDF / PNG / JPG / WEBP)"
              category="certificate"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              value={evidenceFileUrl}
              onChangeUrl={setEvidenceFileUrl}
              onUploaded={(res) => setEvidenceFileSha256(res.sha256)}
              disabled={disabled || isSubmitting}
              helperText="Khi tải tệp lên, mã SHA-256 của file sẽ tự động điền bên dưới."
            />

            <div>
              <label htmlFor="m5-filesha" className={LABEL_CLASS}>
                SHA-256 của tệp minh chứng (64 ký tự hex)
              </label>
              <input
                id="m5-filesha"
                disabled={disabled || isSubmitting}
                value={evidenceFileSha256}
                onChange={(e) => setEvidenceFileSha256(e.target.value)}
                placeholder="Tự động điền sau khi tải tệp minh chứng"
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={disabled || isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Hiển thị công khai trên Dashboard
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Tạo minh chứng (PENDING)"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Danh sách chứng chỉ & Nhật ký xác thực (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có chứng chỉ nào.</p>
          ) : (
            <div className="space-y-4">
              {items.map((cert) => {
                const statusMeta = VERIFICATION_STATUS_META[cert.status];
                return (
                  <div
                    key={cert.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              cert.isPublished
                                ? "bg-slate-100 text-slate-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {cert.isPublished ? "Công khai" : "Đang ẩn"}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                          {cert.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {cert.issuer} · Ngày cấp:{" "}
                          <strong>{cert.issueDate.slice(0, 10)}</strong>
                          {cert.credentialCode && (
                            <>
                              {" "}
                              · Mã: <code>{cert.credentialCode}</code>
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => startEdit(cert)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Sửa
                        </button>
                        <ConfirmDeleteButton
                          disabled={disabled}
                          isDeleting={deletingId === cert.id}
                          onConfirm={() => void handleDelete(cert.id)}
                        />
                      </div>
                    </div>

                    <div className="mt-2 space-y-1 rounded-md bg-slate-50 p-2.5 text-[11px] text-slate-700">
                      <p title={cert.contentSha256} className="break-all">
                        <strong>content_sha256:</strong>{" "}
                        <code className="font-mono">
                          {cert.contentSha256.slice(0, 16)}…
                          {cert.contentSha256.slice(-8)}
                        </code>
                      </p>
                      {cert.verifiedSha256 && (
                        <p title={cert.verifiedSha256} className="break-all">
                          <strong>verified_sha256:</strong>{" "}
                          <code className="font-mono text-emerald-700">
                            {cert.verifiedSha256.slice(0, 16)}…
                            {cert.verifiedSha256.slice(-8)}
                          </code>
                        </p>
                      )}
                      {cert.verifiedBy && (
                        <p>
                          <strong>Người xác thực:</strong>{" "}
                          {cert.verifiedBy.fullName} ({cert.verifiedBy.email}) ·{" "}
                          {formatDateVi(cert.verifiedAt)}
                        </p>
                      )}
                      {cert.verifierNote && (
                        <p>
                          <strong>Ghi chú xác thực:</strong> {cert.verifierNote}
                        </p>
                      )}
                    </div>

                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                      {isSafeHref(cert.credentialUrl) && (
                        <a
                          href={cert.credentialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 hover:underline"
                        >
                          Link đối chiếu ↗
                        </a>
                      )}
                      {isSafeHref(cert.evidenceFileUrl) && (
                        <a
                          href={cert.evidenceFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-700 hover:underline"
                        >
                          Tệp minh chứng ↗
                        </a>
                      )}
                    </div>

                    {cert.verificationLogs && cert.verificationLogs.length > 0 && (
                      <details className="mt-2.5 rounded-md border border-slate-200 px-3 py-2 text-[11px]">
                        <summary className="cursor-pointer font-semibold text-slate-700">
                          Nhật ký xác thực gần nhất ({cert.verificationLogs.length})
                        </summary>
                        <ul className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                          {cert.verificationLogs.map((log) => (
                            <li key={log.id} className="text-slate-600">
                              <span className="font-semibold text-slate-800">
                                {VERIFICATION_ACTION_LABELS[log.action]}
                              </span>{" "}
                              · {formatDateVi(log.createdAt)}
                              {log.actor && ` · ${log.actor.fullName}`}
                              {log.note && ` — ${log.note}`}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M6: Activities                                                             */
/* -------------------------------------------------------------------------- */

function ActivitiesPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: ActivityRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState("");
  const [activityType, setActivityType] = useState<ActivityType>("CLUB");
  const [year, setYear] = useState(2026);
  const [periodLabel, setPeriodLabel] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setOrganization("");
    setActivityType("CLUB");
    setYear(2026);
    setPeriodLabel("");
    setDescription("");
    setEvidenceUrl("");
    setSortOrder(0);
    setIsPublished(true);
  }

  function startEdit(item: ActivityRecord) {
    setEditingId(item.id);
    setTitle(item.title);
    setOrganization(item.organization);
    setActivityType(item.activityType);
    setYear(item.year);
    setPeriodLabel(item.periodLabel);
    setDescription(item.description ?? "");
    setEvidenceUrl(item.evidenceUrl ?? "");
    setSortOrder(item.sortOrder);
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId
        ? `/api/admin/activities/${editingId}`
        : "/api/admin/activities";
      const method = editingId ? "PUT" : "POST";

      await apiJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          organization,
          activityType,
          year,
          periodLabel,
          description,
          evidenceUrl,
          sortOrder,
          isPublished,
        }),
      });
      await onReload();
      resetForm();
      onNotify({
        type: "success",
        message: editingId
          ? "Đã cập nhật hoạt động (M6)."
          : "Đã thêm hoạt động mới (M6).",
      });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M6 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/activities/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa hoạt động." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M6.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật hoạt động" : "Thêm hoạt động (M6)"}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m6-title" className={LABEL_CLASS}>
                Tên hoạt động / Kinh nghiệm *
              </label>
              <input
                id="m6-title"
                required
                disabled={disabled || isSubmitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m6-org" className={LABEL_CLASS}>
                Tổ chức / Doanh nghiệp / CLB *
              </label>
              <input
                id="m6-org"
                required
                disabled={disabled || isSubmitting}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m6-type" className={LABEL_CLASS}>
                  Loại hoạt động
                </label>
                <select
                  id="m6-type"
                  disabled={disabled || isSubmitting}
                  value={activityType}
                  onChange={(e) =>
                    setActivityType(e.target.value as ActivityType)
                  }
                  className={INPUT_CLASS}
                >
                  {(Object.keys(ACTIVITY_TYPE_LABELS) as ActivityType[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {ACTIVITY_TYPE_LABELS[key]}
                      </option>
                    ),
                  )}
                </select>
              </div>
              <div>
                <label htmlFor="m6-year" className={LABEL_CLASS}>
                  Năm *
                </label>
                <input
                  id="m6-year"
                  type="number"
                  min={2000}
                  max={2100}
                  required
                  disabled={disabled || isSubmitting}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value) || 2026)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="m6-period" className={LABEL_CLASS}>
                  Khoảng thời gian *
                </label>
                <input
                  id="m6-period"
                  required
                  disabled={disabled || isSubmitting}
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  placeholder="12/2026 – 02/2027"
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="m6-order" className={LABEL_CLASS}>
                  Thứ tự
                </label>
                <input
                  id="m6-order"
                  type="number"
                  min={0}
                  max={9999}
                  disabled={disabled || isSubmitting}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="m6-desc" className={LABEL_CLASS}>
                Mô tả chi tiết
              </label>
              <textarea
                id="m6-desc"
                rows={3}
                disabled={disabled || isSubmitting}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m6-evidence" className={LABEL_CLASS}>
                Link minh chứng
              </label>
              <input
                id="m6-evidence"
                disabled={disabled || isSubmitting}
                value={evidenceUrl}
                onChange={(e) => setEvidenceUrl(e.target.value)}
                placeholder="https://..."
                className={INPUT_CLASS}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={disabled || isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Hiển thị công khai trên Dashboard
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Thêm hoạt động"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Danh sách hoạt động theo năm (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có hoạt động nào.</p>
          ) : (
            <div className="space-y-3">
              {items.map((act) => (
                <div
                  key={act.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                          {act.year}
                        </span>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                          {ACTIVITY_TYPE_LABELS[act.activityType]}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            act.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {act.isPublished ? "Công khai" : "Đang ẩn"}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                        {act.title}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {act.organization} · {act.periodLabel}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => startEdit(act)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Sửa
                      </button>
                      <ConfirmDeleteButton
                        disabled={disabled}
                        isDeleting={deletingId === act.id}
                        onConfirm={() => void handleDelete(act.id)}
                      />
                    </div>
                  </div>
                  {act.description && (
                    <p className="mt-2 text-xs text-slate-700">
                      {act.description}
                    </p>
                  )}
                  {isSafeHref(act.evidenceUrl) && (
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
          )}
        </SectionCard>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* M7: Posts (Blog)                                                           */
/* -------------------------------------------------------------------------- */

function PostsPanel({
  items,
  disabled,
  onReload,
  onNotify,
}: {
  items: PostRecord[];
  disabled: boolean;
  onReload: () => Promise<void>;
  onNotify: (notice: BannerNotice | null) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [contentMd, setContentMd] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [isPublished, setIsPublished] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setExcerpt("");
    setContentMd("");
    setCoverUrl("");
    setTagsText("");
    setIsPublished(false);
  }

  function startEdit(item: PostRecord) {
    setEditingId(item.id);
    setTitle(item.title);
    setSlug(item.slug);
    setExcerpt(item.excerpt ?? "");
    setContentMd(item.contentMd);
    setCoverUrl(item.coverUrl ?? "");
    setTagsText(item.tags.join(", "));
    setIsPublished(item.isPublished);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onNotify(null);
    setIsSubmitting(true);

    try {
      const url = editingId ? `/api/admin/posts/${editingId}` : "/api/admin/posts";
      const method = editingId ? "PUT" : "POST";

      await apiJson(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || null,
          excerpt,
          contentMd,
          coverUrl,
          tags: tagsText,
          isPublished,
        }),
      });
      await onReload();
      resetForm();
      onNotify({
        type: "success",
        message: editingId
          ? "Đã cập nhật bài viết (M7)."
          : "Đã thêm bài viết mới (M7).",
      });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Thao tác M7 thất bại.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    onNotify(null);
    setDeletingId(id);
    try {
      await apiJson(`/api/admin/posts/${id}`, { method: "DELETE" });
      if (editingId === id) {
        resetForm();
      }
      await onReload();
      onNotify({ type: "success", message: "Đã xóa bài viết." });
    } catch (error) {
      onNotify({
        type: "error",
        message: error instanceof Error ? error.message : "Không thể xóa M7.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="lg:col-span-5">
        <SectionCard
          title={editingId ? "Cập nhật bài viết" : "Viết bài mới (M7)"}
        >
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="m7-title" className={LABEL_CLASS}>
                Tiêu đề bài viết *
              </label>
              <input
                id="m7-title"
                required
                disabled={disabled || isSubmitting}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m7-slug" className={LABEL_CLASS}>
                Slug (tự tạo nếu để trống)
              </label>
              <input
                id="m7-slug"
                disabled={disabled || isSubmitting}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="bai-viet-chia-se-ky-thuat"
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m7-excerpt" className={LABEL_CLASS}>
                Tóm tắt ngắn (Excerpt)
              </label>
              <textarea
                id="m7-excerpt"
                rows={2}
                disabled={disabled || isSubmitting}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="m7-content" className={LABEL_CLASS}>
                Nội dung Markdown *
              </label>
              <textarea
                id="m7-content"
                rows={6}
                required
                disabled={disabled || isSubmitting}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
            </div>

            <FileUploadField
              label="Ảnh bìa bài viết (PNG/JPG/WEBP)"
              category="post"
              accept="image/png,image/jpeg,image/webp"
              value={coverUrl}
              onChangeUrl={setCoverUrl}
              disabled={disabled || isSubmitting}
            />

            <div>
              <label htmlFor="m7-tags" className={LABEL_CLASS}>
                Thẻ (Tags — phân cách bằng dấu phẩy)
              </label>
              <input
                id="m7-tags"
                disabled={disabled || isSubmitting}
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="PostgreSQL, Security, Next.js"
                className={INPUT_CLASS}
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={isPublished}
                disabled={disabled || isSubmitting}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700"
              />
              Xuất bản công khai
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={disabled || isSubmitting}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                {isSubmitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Lưu cập nhật"
                    : "Tạo bài viết"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Hủy sửa
                </button>
              )}
            </div>
          </form>
        </SectionCard>
      </div>

      <div className="lg:col-span-7">
        <SectionCard title={`Danh sách bài viết Blog (${items.length})`}>
          {items.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có bài viết nào.</p>
          ) : (
            <div className="space-y-3">
              {items.map((post) => (
                <div
                  key={post.id}
                  className="rounded-lg border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            post.isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {post.isPublished ? "Đã xuất bản" : "Bản nháp"}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {post.publishedAt
                            ? `Xuất bản: ${formatDateVi(post.publishedAt)}`
                            : "Chưa xuất bản"}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                        {post.title}
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Slug: <code>{post.slug}</code>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => startEdit(post)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Sửa
                      </button>
                      <ConfirmDeleteButton
                        disabled={disabled}
                        isDeleting={deletingId === post.id}
                        onConfirm={() => void handleDelete(post.id)}
                      />
                    </div>
                  </div>

                  {post.excerpt && (
                    <p className="mt-2 text-xs text-slate-700">{post.excerpt}</p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        #{tag}
                      </span>
                    ))}
                    {isSafeHref(post.coverUrl) && (
                      <a
                        href={post.coverUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto text-xs font-semibold text-blue-700 hover:underline"
                      >
                        Ảnh bìa ↗
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
