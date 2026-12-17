import QRCode from "qrcode";
import {
  DIGITAL_DOMAIN_LABELS,
  DIGITAL_DOMAIN_ORDER,
  type ActivityType,
  type DigitalDomain,
  type SkillCategory,
  type VerificationAction,
  type VerificationStatus,
} from "@/components/admin/types";
import { isValidUuid } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { computeCertificateContentSha256 } from "@/lib/hash";

export type PublicDbState = "connected" | "not_configured" | "error";

export interface QrSvgData {
  size: number;
  pathData: string;
}

export interface PublicProfile {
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

export interface PublicEducation {
  id: string;
  school: string;
  major: string;
  cohort: string;
  periodLabel: string;
  gpa: string | null;
  highlights: string | null;
  sortOrder: number;
}

export interface PublicSkill {
  id: string;
  name: string;
  category: SkillCategory;
  digitalDomain: DigitalDomain;
  proficiency: number;
  evidenceUrl: string | null;
  sortOrder: number;
}

export interface DigitalDomainSummary {
  domain: DigitalDomain;
  label: string;
  shortLabel: string;
  averageProficiency: number;
  skillCount: number;
  skills: PublicSkill[];
}

export interface PublicProject {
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
}

export interface PublicCertificate {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  credentialCode: string | null;
  credentialUrl: string | null;
  evidenceFileUrl: string | null;
  evidenceFileSha256: string | null;
  contentSha256: string;
  recomputedSha256: string;
  verifiedSha256: string | null;
  status: VerificationStatus;
  integrityValid: boolean;
  isAuthenticVerified: boolean;
  verifierName: string | null;
  verifiedAt: string | null;
  verifierNote: string | null;
  verifyPath: string;
  verifyUrl: string;
  qrSvg: QrSvgData;
}

export interface PublicVerificationLog {
  id: string;
  action: VerificationAction;
  actorName: string | null;
  actorRole: string | null;
  previousHash: string | null;
  newHash: string | null;
  note: string | null;
  createdAt: string;
}

export interface PublicCertificateDetail extends PublicCertificate {
  verificationLogs: PublicVerificationLog[];
}

export interface PublicActivity {
  id: string;
  title: string;
  organization: string;
  activityType: ActivityType;
  year: number;
  periodLabel: string;
  description: string | null;
  evidenceUrl: string | null;
  sortOrder: number;
}

export interface PublicPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  contentMd: string;
  coverUrl: string | null;
  tags: string[];
  publishedAt: string | null;
  createdAt: string;
}

export interface PublicPortfolioData {
  dbState: PublicDbState;
  profile: PublicProfile | null;
  educations: PublicEducation[];
  skills: PublicSkill[];
  domainSummary: DigitalDomainSummary[];
  projects: PublicProject[];
  certificates: PublicCertificate[];
  activities: PublicActivity[];
  posts: PublicPost[];
}

export const DIGITAL_DOMAIN_SHORT_LABELS: Record<DigitalDomain, string> = {
  DATA_LITERACY: "Khai thác dữ liệu",
  COMMUNICATION_COLLAB: "Giao tiếp & Hợp tác",
  DIGITAL_CONTENT: "Sáng tạo nội dung",
  SAFETY: "An toàn thông tin",
  PROBLEM_SOLVING: "Giải quyết vấn đề",
  AI_APPLICATION: "Ứng dụng AI",
};

export function isSafePublicHref(url: string | null | undefined): url is string {
  if (!url) {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith("/")) {
    return (
      !trimmed.startsWith("//") &&
      !trimmed.includes("..") &&
      !trimmed.includes("\\")
    );
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getPublicSiteBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  return "https://ngminhtue.id.vn";
}

export function buildQrSvgPath(text: string): QrSvgData {
  const qr = QRCode.create(text, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const parts: string[] = [];

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (qr.modules.get(row, col)) {
        parts.push(`M${col} ${row}h1v1h-1z`);
      }
    }
  }

  return {
    size,
    pathData: parts.join(""),
  };
}

function buildEmptyDomainSummary(): DigitalDomainSummary[] {
  return DIGITAL_DOMAIN_ORDER.map((domain) => ({
    domain,
    label: DIGITAL_DOMAIN_LABELS[domain],
    shortLabel: DIGITAL_DOMAIN_SHORT_LABELS[domain],
    averageProficiency: 0,
    skillCount: 0,
    skills: [],
  }));
}

function buildEmptyPortfolio(dbState: PublicDbState): PublicPortfolioData {
  return {
    dbState,
    profile: null,
    educations: [],
    skills: [],
    domainSummary: buildEmptyDomainSummary(),
    projects: [],
    certificates: [],
    activities: [],
    posts: [],
  };
}

function mapPublicCertificate(cert: {
  id: string;
  title: string;
  issuer: string;
  issueDate: Date;
  credentialCode: string | null;
  credentialUrl: string | null;
  evidenceFileUrl: string | null;
  evidenceFileSha256: string | null;
  contentSha256: string;
  verifiedSha256: string | null;
  status: VerificationStatus;
  verifiedBy: { fullName: string } | null;
  verifiedAt: Date | null;
  verifierNote: string | null;
}): PublicCertificate {
  const recomputedSha256 = computeCertificateContentSha256({
    title: cert.title,
    issuer: cert.issuer,
    issueDate: cert.issueDate,
    credentialCode: cert.credentialCode,
    credentialUrl: cert.credentialUrl,
    evidenceFileSha256: cert.evidenceFileSha256,
  }).toLowerCase();

  const contentLower = cert.contentSha256.toLowerCase();
  const verifiedLower = cert.verifiedSha256?.toLowerCase() ?? null;

  const integrityValid =
    contentLower === recomputedSha256 &&
    (cert.status !== "VERIFIED" || verifiedLower === contentLower);

  const isAuthenticVerified = cert.status === "VERIFIED" && integrityValid;
  const verifyPath = `/verify/${cert.id}`;
  const verifyUrl = `${getPublicSiteBaseUrl()}${verifyPath}`;

  return {
    id: cert.id,
    title: cert.title,
    issuer: cert.issuer,
    issueDate: cert.issueDate.toISOString().slice(0, 10),
    credentialCode: cert.credentialCode,
    credentialUrl: cert.credentialUrl,
    evidenceFileUrl: cert.evidenceFileUrl,
    evidenceFileSha256: cert.evidenceFileSha256,
    contentSha256: cert.contentSha256,
    recomputedSha256,
    verifiedSha256: cert.verifiedSha256,
    status: cert.status,
    integrityValid,
    isAuthenticVerified,
    verifierName: cert.verifiedBy?.fullName ?? null,
    verifiedAt: cert.verifiedAt ? cert.verifiedAt.toISOString() : null,
    verifierNote: cert.verifierNote,
    verifyPath,
    verifyUrl,
    qrSvg: buildQrSvgPath(verifyUrl),
  };
}

export async function getPublicPortfolioData(): Promise<PublicPortfolioData> {
  if (!process.env.DATABASE_URL) {
    return buildEmptyPortfolio("not_configured");
  }

  try {
    const [
      profileRow,
      educationRows,
      skillRows,
      projectRows,
      certificateRows,
      activityRows,
      postRows,
    ] = await Promise.all([
      prisma.profile.findFirst({ orderBy: { updatedAt: "desc" } }),
      prisma.education.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.skill.findMany({
        where: { isPublished: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.project.findMany({
        where: { isPublished: true },
        orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.certificate.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        include: {
          verifiedBy: { select: { fullName: true } },
        },
      }),
      prisma.activity.findMany({
        where: { isPublished: true },
        orderBy: [{ year: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.post.findMany({
        where: { isPublished: true },
        orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      }),
    ]);

    const skills: PublicSkill[] = skillRows.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      digitalDomain: s.digitalDomain,
      proficiency: s.proficiency,
      evidenceUrl: s.evidenceUrl,
      sortOrder: s.sortOrder,
    }));

    const domainSummary: DigitalDomainSummary[] = DIGITAL_DOMAIN_ORDER.map(
      (domain) => {
        const domainSkills = skills.filter((s) => s.digitalDomain === domain);
        const averageProficiency =
          domainSkills.length > 0
            ? Math.round(
                domainSkills.reduce((sum, s) => sum + s.proficiency, 0) /
                  domainSkills.length,
              )
            : 0;

        return {
          domain,
          label: DIGITAL_DOMAIN_LABELS[domain],
          shortLabel: DIGITAL_DOMAIN_SHORT_LABELS[domain],
          averageProficiency,
          skillCount: domainSkills.length,
          skills: domainSkills,
        };
      },
    );

    return {
      dbState: "connected",
      profile: profileRow
        ? {
            id: profileRow.id,
            fullName: profileRow.fullName,
            headline: profileRow.headline,
            major: profileRow.major,
            cohort: profileRow.cohort,
            university: profileRow.university,
            summary: profileRow.summary,
            careerGoal: profileRow.careerGoal,
            avatarUrl: profileRow.avatarUrl,
            cvPdfUrl: profileRow.cvPdfUrl,
            contactEmail: profileRow.contactEmail,
            githubUrl: profileRow.githubUrl,
            linkedinUrl: profileRow.linkedinUrl,
            websiteUrl: profileRow.websiteUrl,
            updatedAt: profileRow.updatedAt.toISOString(),
          }
        : null,
      educations: educationRows.map((e) => ({
        id: e.id,
        school: e.school,
        major: e.major,
        cohort: e.cohort,
        periodLabel: e.periodLabel,
        gpa: e.gpa,
        highlights: e.highlights,
        sortOrder: e.sortOrder,
      })),
      skills,
      domainSummary,
      projects: projectRows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        problem: p.problem,
        role: p.role,
        tools: p.tools,
        result: p.result,
        demoUrl: p.demoUrl,
        repoUrl: p.repoUrl,
        thumbnailUrl: p.thumbnailUrl,
        evidenceUrls: p.evidenceUrls,
        featured: p.featured,
        sortOrder: p.sortOrder,
      })),
      certificates: certificateRows.map(mapPublicCertificate),
      activities: activityRows.map((a) => ({
        id: a.id,
        title: a.title,
        organization: a.organization,
        activityType: a.activityType,
        year: a.year,
        periodLabel: a.periodLabel,
        description: a.description,
        evidenceUrl: a.evidenceUrl,
        sortOrder: a.sortOrder,
      })),
      posts: postRows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        excerpt: p.excerpt,
        contentMd: p.contentMd,
        coverUrl: p.coverUrl,
        tags: p.tags,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  } catch (error) {
    console.error(
      "[portfolio-data]",
      error instanceof Error ? error.message : String(error),
    );
    return buildEmptyPortfolio("error");
  }
}

export async function getPublicCertificateById(id: string): Promise<{
  dbState: PublicDbState;
  certificate: PublicCertificateDetail | null;
}> {
  if (!process.env.DATABASE_URL) {
    return { dbState: "not_configured", certificate: null };
  }

  if (!isValidUuid(id)) {
    return { dbState: "connected", certificate: null };
  }

  try {
    const cert = await prisma.certificate.findFirst({
      where: { id, isPublished: true },
      include: {
        verifiedBy: { select: { fullName: true } },
        verificationLogs: {
          orderBy: { createdAt: "desc" },
          take: 20,
          include: {
            actor: { select: { fullName: true, role: true } },
          },
        },
      },
    });

    if (!cert) {
      return { dbState: "connected", certificate: null };
    }

    const base = mapPublicCertificate(cert);
    return {
      dbState: "connected",
      certificate: {
        ...base,
        verificationLogs: cert.verificationLogs.map((log) => ({
          id: log.id,
          action: log.action,
          actorName: log.actor?.fullName ?? null,
          actorRole: log.actor?.role ?? null,
          previousHash: log.previousHash,
          newHash: log.newHash,
          note: log.note,
          createdAt: log.createdAt.toISOString(),
        })),
      },
    };
  } catch (error) {
    console.error(
      "[portfolio-data:cert]",
      error instanceof Error ? error.message : String(error),
    );
    return { dbState: "error", certificate: null };
  }
}

export async function getPublicPostBySlug(slug: string): Promise<{
  dbState: PublicDbState;
  post: PublicPost | null;
}> {
  if (!process.env.DATABASE_URL) {
    return { dbState: "not_configured", post: null };
  }

  try {
    const post = await prisma.post.findFirst({
      where: { slug, isPublished: true },
    });

    if (!post) {
      return { dbState: "connected", post: null };
    }

    return {
      dbState: "connected",
      post: {
        id: post.id,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        contentMd: post.contentMd,
        coverUrl: post.coverUrl,
        tags: post.tags,
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
        createdAt: post.createdAt.toISOString(),
      },
    };
  } catch (error) {
    console.error(
      "[portfolio-data:post]",
      error instanceof Error ? error.message : String(error),
    );
    return { dbState: "error", post: null };
  }
}
