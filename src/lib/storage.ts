import { createHash, randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const UPLOAD_CATEGORIES = [
  "cv",
  "avatar",
  "project",
  "certificate",
  "post",
] as const;

export type UploadCategory = (typeof UPLOAD_CATEGORIES)[number];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

type AllowedMimeType =
  | "application/pdf"
  | "image/png"
  | "image/jpeg"
  | "image/webp";

const ALLOWED_MIMES_BY_CATEGORY: Record<UploadCategory, readonly AllowedMimeType[]> = {
  cv: ["application/pdf"],
  certificate: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
  avatar: ["image/png", "image/jpeg", "image/webp"],
  project: ["image/png", "image/jpeg", "image/webp"],
  post: ["image/png", "image/jpeg", "image/webp"],
};

const EXT_BY_MIME: Record<AllowedMimeType, string> = {
  "application/pdf": ".pdf",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/webp": ".webp",
};

const CONTENT_TYPE_BY_EXT: Record<string, AllowedMimeType> = {
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export interface UploadResult {
  url: string;
  sha256: string;
  mimeType: AllowedMimeType;
  size: number;
  driver: "local" | "cloudinary";
}

export class StorageError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "StorageError";
    this.statusCode = statusCode;
  }
}

export function isUploadCategory(value: string): value is UploadCategory {
  return (UPLOAD_CATEGORIES as readonly string[]).includes(value);
}

function detectMimeFromMagicBytes(buffer: Buffer): AllowedMimeType | null {
  if (buffer.length >= 5 && buffer.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }

  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return "image/jpeg";
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  return null;
}

function normalizeClientMime(mime: string): string {
  const lower = mime.trim().toLowerCase();
  return lower === "image/jpg" ? "image/jpeg" : lower;
}

export async function saveUploadedFile(
  file: File,
  categoryRaw: string,
): Promise<UploadResult> {
  if (!isUploadCategory(categoryRaw)) {
    throw new StorageError(
      "Danh mục upload không hợp lệ (chỉ hỗ trợ cv, avatar, project, certificate, post).",
      400,
    );
  }

  if (file.size === 0) {
    throw new StorageError("File tải lên đang rỗng.", 400);
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new StorageError("Kích thước file vượt quá giới hạn 10 MB.", 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detectedMime = detectMimeFromMagicBytes(buffer);

  if (!detectedMime) {
    throw new StorageError(
      "Định dạng file không hợp lệ (chỉ chấp nhận PDF, PNG, JPG hoặc WEBP thực tế).",
      400,
    );
  }

  const clientMime = normalizeClientMime(file.type || "");
  if (
    clientMime &&
    clientMime !== "application/octet-stream" &&
    clientMime !== detectedMime
  ) {
    throw new StorageError(
      "MIME type khai báo không khớp với nội dung thực tế của file.",
      400,
    );
  }

  const allowedForCategory = ALLOWED_MIMES_BY_CATEGORY[categoryRaw];
  if (!allowedForCategory.includes(detectedMime)) {
    throw new StorageError(
      `Danh mục "${categoryRaw}" không hỗ trợ định dạng ${detectedMime}.`,
      400,
    );
  }

  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const driver = (process.env.STORAGE_DRIVER?.trim().toLowerCase() || "local");

  if (driver === "local") {
    const ext = EXT_BY_MIME[detectedMime];
    const filename = `${randomUUID()}${ext}`;
    const targetDir = path.resolve(process.cwd(), "uploads", categoryRaw);
    await mkdir(targetDir, { recursive: true });
    await writeFile(path.join(targetDir, filename), buffer);

    return {
      url: `/api/uploads/${categoryRaw}/${filename}`,
      sha256,
      mimeType: detectedMime,
      size: buffer.length,
      driver: "local",
    };
  }

  if (driver === "cloudinary") {
    return uploadToCloudinary(buffer, categoryRaw, detectedMime, sha256);
  }

  throw new StorageError(
    `STORAGE_DRIVER="${driver}" chưa được hỗ trợ (dùng "local" hoặc "cloudinary").`,
    500,
  );
}

async function uploadToCloudinary(
  buffer: Buffer,
  category: UploadCategory,
  mimeType: AllowedMimeType,
  sha256: string,
): Promise<UploadResult> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new StorageError(
      "Chưa cấu hình đầy đủ CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.",
      503,
    );
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = `e-portfolio/${category}`;
  const signaturePayload = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signaturePayload).digest("hex");

  const resourceType = mimeType === "application/pdf" ? "raw" : "image";
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`;

  const formData = new FormData();
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  formData.append("file", blob, `upload${EXT_BY_MIME[mimeType]}`);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("folder", folder);
  formData.append("signature", signature);

  const response = await fetch(endpoint, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new StorageError(
      "Upload file lên Cloudinary thất bại. Kiểm tra lại cấu hình hoặc hạn mức tài khoản.",
      502,
    );
  }

  const payload = (await response.json()) as { secure_url?: unknown };
  if (typeof payload.secure_url !== "string" || !payload.secure_url) {
    throw new StorageError(
      "Cloudinary không trả về secure_url hợp lệ.",
      502,
    );
  }

  return {
    url: payload.secure_url,
    sha256,
    mimeType,
    size: buffer.length,
    driver: "cloudinary",
  };
}

export function resolveLocalUploadPath(segments: string[]): {
  filePath: string;
  contentType: AllowedMimeType;
} | null {
  if (segments.length !== 2) {
    return null;
  }

  const [category, filename] = segments;
  if (!isUploadCategory(category)) {
    return null;
  }

  if (
    !filename ||
    filename.includes("..") ||
    !/^[a-zA-Z0-9._-]+$/.test(filename)
  ) {
    return null;
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = CONTENT_TYPE_BY_EXT[ext];
  if (!contentType) {
    return null;
  }

  const uploadsRoot = path.resolve(process.cwd(), "uploads");
  const resolved = path.resolve(uploadsRoot, category, filename);
  if (!resolved.startsWith(uploadsRoot + path.sep)) {
    return null;
  }

  return { filePath: resolved, contentType };
}
