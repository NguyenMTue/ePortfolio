import { z } from "zod";

const SAFE_RELATIVE_PATH_REGEX = /^\/[a-zA-Z0-9._/-]+$/;
const SHA256_HEX_REGEX = /^[0-9a-f]{64}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isSafeUrlOrPath(value: string): boolean {
  if (value.length > 2048) {
    return false;
  }

  if (value.startsWith("/")) {
    if (value.includes("..") || value.includes("//") || value.includes("\\")) {
      return false;
    }
    return SAFE_RELATIVE_PATH_REGEX.test(value);
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidIsoDateString(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function requiredString(label: string, max = 500) {
  return z
    .string({
      required_error: `${label} là bắt buộc.`,
      invalid_type_error: `${label} phải là chuỗi ký tự.`,
    })
    .trim()
    .min(1, `${label} không được để trống.`)
    .max(max, `${label} tối đa ${max} ký tự.`);
}

function optionalString(max = 500) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return null;
      }
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || val.length <= max, {
      message: `Trường văn bản tối đa ${max} ký tự.`,
    });
}

export const optionalSafeUrlSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val) => {
    if (val === null || val === undefined) {
      return null;
    }
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : null;
  })
  .refine((val) => val === null || isSafeUrlOrPath(val), {
    message:
      "URL không hợp lệ. Chỉ chấp nhận đường dẫn http://, https:// hoặc /api/uploads/...",
  });

function stringArraySchema(minItems = 0, emptyMessage = "Cần ít nhất 1 mục.") {
  return z
    .union([z.array(z.string()), z.string(), z.undefined(), z.null()])
    .transform((val) => {
      if (val === undefined || val === null) {
        return [];
      }
      const rawItems = Array.isArray(val) ? val : val.split(",");
      return rawItems.map((item) => item.trim()).filter((item) => item.length > 0);
    })
    .refine((items) => items.length >= minItems, {
      message: emptyMessage,
    })
    .refine((items) => items.every((item) => item.length <= 120), {
      message: "Mỗi mục trong danh sách tối đa 120 ký tự.",
    });
}

const safeUrlArraySchema = z
  .union([z.array(z.string()), z.string(), z.undefined(), z.null()])
  .transform((val) => {
    if (val === undefined || val === null) {
      return [];
    }
    const rawItems = Array.isArray(val) ? val : val.split(/[\n,]+/);
    return rawItems.map((item) => item.trim()).filter((item) => item.length > 0);
  })
  .refine((items) => items.every((item) => isSafeUrlOrPath(item)), {
    message: "Danh sách minh chứng chứa URL không hợp lệ.",
  });

// M1: Profile
export const profileSchema = z.object({
  fullName: requiredString("Họ và tên", 150),
  headline: requiredString("Tiêu đề nghề nghiệp", 250),
  major: requiredString("Ngành học", 150),
  cohort: requiredString("Khóa / Niên khóa", 100),
  university: requiredString("Trường đại học", 200),
  summary: requiredString("Tóm tắt bản thân", 5000),
  careerGoal: requiredString("Mục tiêu nghề nghiệp", 5000),
  avatarUrl: optionalSafeUrlSchema,
  cvPdfUrl: optionalSafeUrlSchema,
  contactEmail: z
    .string({
      required_error: "Email liên hệ là bắt buộc.",
      invalid_type_error: "Email liên hệ phải là chuỗi ký tự.",
    })
    .trim()
    .email("Email liên hệ không đúng định dạng.")
    .max(200, "Email liên hệ tối đa 200 ký tự."),
  githubUrl: optionalSafeUrlSchema,
  linkedinUrl: optionalSafeUrlSchema,
  websiteUrl: optionalSafeUrlSchema,
});

// M2: Education
export const educationSchema = z.object({
  school: requiredString("Tên trường", 200),
  major: requiredString("Chuyên ngành", 150),
  cohort: requiredString("Khóa học", 100),
  periodLabel: requiredString("Thời gian học", 100),
  gpa: optionalString(50),
  highlights: optionalString(5000),
  sortOrder: z.coerce
    .number({ invalid_type_error: "Thứ tự sắp xếp phải là số nguyên." })
    .int("Thứ tự sắp xếp phải là số nguyên.")
    .min(0, "Thứ tự sắp xếp tối thiểu 0.")
    .max(9999, "Thứ tự sắp xếp tối đa 9999.")
    .default(0),
  isPublished: z.boolean().default(true),
});

// M3: Skill
export const skillSchema = z.object({
  name: requiredString("Tên kỹ năng", 150),
  category: z.enum(["TECHNICAL", "SOFT_SKILL", "LANGUAGE", "DIGITAL_TOOL"], {
    errorMap: () => ({ message: "Nhóm kỹ năng không hợp lệ." }),
  }),
  digitalDomain: z.enum(
    [
      "DATA_LITERACY",
      "COMMUNICATION_COLLAB",
      "DIGITAL_CONTENT",
      "SAFETY",
      "PROBLEM_SOLVING",
      "AI_APPLICATION",
    ],
    {
      errorMap: () => ({ message: "Miền năng lực số không hợp lệ." }),
    },
  ),
  proficiency: z.coerce
    .number({ invalid_type_error: "Mức thành thạo phải là số nguyên." })
    .int("Mức thành thạo phải là số nguyên.")
    .min(0, "Mức thành thạo tối thiểu 0.")
    .max(100, "Mức thành thạo tối đa 100."),
  evidenceUrl: optionalSafeUrlSchema,
  sortOrder: z.coerce
    .number({ invalid_type_error: "Thứ tự sắp xếp phải là số nguyên." })
    .int("Thứ tự sắp xếp phải là số nguyên.")
    .min(0)
    .max(9999)
    .default(0),
  isPublished: z.boolean().default(true),
});

// M4: Project
export const projectSchema = z.object({
  slug: optionalString(150),
  title: requiredString("Tên dự án", 200),
  problem: requiredString("Bài toán / Vấn đề", 5000),
  role: requiredString("Vai trò", 150),
  tools: stringArraySchema(1, "Cần nhập ít nhất 1 công cụ/công nghệ."),
  result: requiredString("Kết quả đạt được", 5000),
  demoUrl: optionalSafeUrlSchema,
  repoUrl: optionalSafeUrlSchema,
  thumbnailUrl: optionalSafeUrlSchema,
  evidenceUrls: safeUrlArraySchema,
  featured: z.boolean().default(false),
  sortOrder: z.coerce
    .number({ invalid_type_error: "Thứ tự sắp xếp phải là số nguyên." })
    .int("Thứ tự sắp xếp phải là số nguyên.")
    .min(0)
    .max(9999)
    .default(0),
  isPublished: z.boolean().default(true),
});

// M5: Certificate (explicitly omits status, verifiedSha256, verifiedById, verifiedAt, verifierNote)
export const certificateSchema = z.object({
  title: requiredString("Tên chứng chỉ / thành tích", 250),
  issuer: requiredString("Đơn vị cấp", 200),
  issueDate: z
    .string({
      required_error: "Ngày cấp là bắt buộc.",
      invalid_type_error: "Ngày cấp phải là chuỗi YYYY-MM-DD.",
    })
    .trim()
    .refine(isValidIsoDateString, {
      message: "Ngày cấp phải đúng định dạng YYYY-MM-DD hợp lệ.",
    }),
  credentialCode: optionalString(150),
  credentialUrl: optionalSafeUrlSchema,
  evidenceFileUrl: optionalSafeUrlSchema,
  evidenceFileSha256: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return null;
      }
      const trimmed = val.trim().toLowerCase();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || SHA256_HEX_REGEX.test(val), {
      message: "Mã băm file minh chứng phải là chuỗi SHA-256 64 ký tự hex.",
    }),
  isPublished: z.boolean().default(true),
});

// M6: Activity
export const activitySchema = z.object({
  title: requiredString("Tên hoạt động", 200),
  organization: requiredString("Tổ chức / Đơn vị", 200),
  activityType: z.enum(["INTERNSHIP", "WORK", "CLUB", "VOLUNTEER", "UNION"], {
    errorMap: () => ({ message: "Loại hoạt động không hợp lệ." }),
  }),
  year: z.coerce
    .number({ invalid_type_error: "Năm hoạt động phải là số nguyên." })
    .int("Năm hoạt động phải là số nguyên.")
    .min(2000, "Năm hoạt động tối thiểu 2000.")
    .max(2100, "Năm hoạt động tối đa 2100."),
  periodLabel: requiredString("Khoảng thời gian", 100),
  description: optionalString(5000),
  evidenceUrl: optionalSafeUrlSchema,
  sortOrder: z.coerce
    .number({ invalid_type_error: "Thứ tự sắp xếp phải là số nguyên." })
    .int("Thứ tự sắp xếp phải là số nguyên.")
    .min(0)
    .max(9999)
    .default(0),
  isPublished: z.boolean().default(true),
});

// M7: Post
export const postSchema = z.object({
  slug: optionalString(150),
  title: requiredString("Tiêu đề bài viết", 250),
  excerpt: optionalString(1000),
  contentMd: requiredString("Nội dung bài viết (Markdown)", 50000),
  coverUrl: optionalSafeUrlSchema,
  tags: stringArraySchema(0),
  isPublished: z.boolean().default(false),
  publishedAt: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((val) => {
      if (val === null || val === undefined) {
        return null;
      }
      const trimmed = val.trim();
      return trimmed.length > 0 ? trimmed : null;
    })
    .refine((val) => val === null || !Number.isNaN(Date.parse(val)), {
      message: "Ngày xuất bản không đúng định dạng ngày giờ hợp lệ.",
    }),
});
