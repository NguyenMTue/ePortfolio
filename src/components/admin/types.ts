export type AdminTabId =
  | "profile"
  | "educations"
  | "skills"
  | "projects"
  | "certificates"
  | "activities"
  | "posts";

export type SkillCategory =
  | "TECHNICAL"
  | "SOFT_SKILL"
  | "LANGUAGE"
  | "DIGITAL_TOOL";

export type DigitalDomain =
  | "DATA_LITERACY"
  | "COMMUNICATION_COLLAB"
  | "DIGITAL_CONTENT"
  | "SAFETY"
  | "PROBLEM_SOLVING"
  | "AI_APPLICATION";

export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export type VerificationAction =
  | "SUBMITTED"
  | "EDITED_RESET_PENDING"
  | "VERIFIED"
  | "REJECTED";

export type ActivityType =
  | "INTERNSHIP"
  | "WORK"
  | "CLUB"
  | "VOLUNTEER"
  | "UNION";

export interface ProfileRecord {
  id: string;
  fullName: string;
  headline: string;
  major: string;
  cohort: string;
  university: string;
  summary: string;
  careerGoal: string;
  avatarUrl: string | null;
  cvPdfUrl: string | null;
  contactEmail: string;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  updatedAt: string;
}

export interface EducationRecord {
  id: string;
  school: string;
  major: string;
  cohort: string;
  periodLabel: string;
  gpa: string | null;
  highlights: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SkillRecord {
  id: string;
  name: string;
  category: SkillCategory;
  digitalDomain: DigitalDomain;
  proficiency: number;
  evidenceUrl: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRecord {
  id: string;
  slug: string;
  title: string;
  problem: string;
  role: string;
  tools: string[];
  result: string;
  demoUrl: string | null;
  repoUrl: string | null;
  thumbnailUrl: string | null;
  evidenceUrls: string[];
  featured: boolean;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VerificationLogRecord {
  id: string;
  certificateId: string;
  actorId: string | null;
  actor?: {
    id: string;
    fullName: string;
    email: string;
    role: "ADMIN" | "VERIFIER";
  } | null;
  action: VerificationAction;
  previousHash: string | null;
  newHash: string | null;
  note: string | null;
  createdAt: string;
}

export interface CertificateRecord {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialCode: string | null;
  credentialUrl: string | null;
  evidenceFileUrl: string | null;
  evidenceFileSha256: string | null;
  contentSha256: string;
  verifiedSha256: string | null;
  status: VerificationStatus;
  verifiedById: string | null;
  verifiedBy?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  verifiedAt: string | null;
  verifierNote: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  verificationLogs?: VerificationLogRecord[];
}

export interface ActivityRecord {
  id: string;
  title: string;
  organization: string;
  activityType: ActivityType;
  year: number;
  periodLabel: string;
  description: string | null;
  evidenceUrl: string | null;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PostRecord {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  contentMd: string;
  coverUrl: string | null;
  tags: string[];
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UploadApiResult {
  url: string;
  sha256: string;
  mimeType: string;
  size: number;
  driver: "local" | "cloudinary";
}

export const SKILL_CATEGORY_LABELS: Record<SkillCategory, string> = {
  TECHNICAL: "Kỹ thuật (Technical)",
  SOFT_SKILL: "Kỹ năng mềm (Soft Skill)",
  LANGUAGE: "Ngoại ngữ (Language)",
  DIGITAL_TOOL: "Công cụ số (Digital Tool)",
};

export const DIGITAL_DOMAIN_ORDER: DigitalDomain[] = [
  "DATA_LITERACY",
  "COMMUNICATION_COLLAB",
  "DIGITAL_CONTENT",
  "SAFETY",
  "PROBLEM_SOLVING",
  "AI_APPLICATION",
];

export const DIGITAL_DOMAIN_LABELS: Record<DigitalDomain, string> = {
  DATA_LITERACY: "1. Khai thác dữ liệu & thông tin",
  COMMUNICATION_COLLAB: "2. Giao tiếp & hợp tác số",
  DIGITAL_CONTENT: "3. Sáng tạo nội dung số",
  SAFETY: "4. An toàn & bảo mật thông tin",
  PROBLEM_SOLVING: "5. Giải quyết vấn đề",
  AI_APPLICATION: "6. Ứng dụng Trí tuệ nhân tạo (AI)",
};

export const ACTIVITY_TYPE_LABELS: Record<ActivityType, string> = {
  INTERNSHIP: "Thực tập",
  WORK: "Công việc / Dự án",
  CLUB: "CLB / Cuộc thi",
  VOLUNTEER: "Tình nguyện",
  UNION: "Đoàn – Hội",
};

export const VERIFICATION_STATUS_META: Record<
  VerificationStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: "Chờ xác thực (PENDING)",
    badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
  },
  VERIFIED: {
    label: "Đã xác thực (VERIFIED)",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  REJECTED: {
    label: "Từ chối (REJECTED)",
    badgeClass: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

export const VERIFICATION_ACTION_LABELS: Record<VerificationAction, string> = {
  SUBMITTED: "Gửi minh chứng",
  EDITED_RESET_PENDING: "Sửa sau duyệt (reset PENDING)",
  VERIFIED: "Verifier duyệt",
  REJECTED: "Verifier từ chối",
};
