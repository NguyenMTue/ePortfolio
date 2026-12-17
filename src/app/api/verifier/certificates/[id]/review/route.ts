import { NextResponse } from "next/server";
import { z } from "zod";
import {
  handlePrismaError,
  parseValidatedBody,
  validateIdParam,
} from "@/lib/admin-api";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeCertificateContentSha256 } from "@/lib/hash";

export const dynamic = "force-dynamic";

const reviewSchema = z
  .object({
    decision: z.enum(["VERIFIED", "REJECTED"], {
      errorMap: () => ({
        message: "Quyết định xác thực phải là VERIFIED hoặc REJECTED.",
      }),
    }),
    expectedContentSha256: z
      .string({
        required_error:
          "Thiếu mã expectedContentSha256 để đối chiếu chống thay đổi.",
        invalid_type_error: "expectedContentSha256 phải là chuỗi hex.",
      })
      .trim()
      .regex(
        /^[0-9a-f]{64}$/i,
        "expectedContentSha256 phải là chuỗi SHA-256 64 ký tự hex.",
      )
      .transform((val) => val.toLowerCase()),
    note: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((val) => {
        if (val === null || val === undefined) {
          return null;
        }
        const trimmed = val.trim();
        return trimmed.length > 0 ? trimmed : null;
      })
      .refine((val) => val === null || val.length <= 1000, {
        message: "Ghi chú xác thực tối đa 1000 ký tự.",
      }),
  })
  .superRefine((val, ctx) => {
    if (val.decision === "REJECTED" && !val.note) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "Vui lòng nhập lý do khi từ chối minh chứng (REJECTED).",
      });
    }
  });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "Hệ thống chưa cấu hình DATABASE_URL." },
      { status: 503 },
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." },
      { status: 401 },
    );
  }

  if (session.role !== "VERIFIER") {
    return NextResponse.json(
      { error: "Chỉ tài khoản VERIFIER mới có quyền duyệt minh chứng M5." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  const invalidId = validateIdParam(id);
  if (invalidId) {
    return invalidId;
  }

  const parsed = await parseValidatedBody(request, reviewSchema);
  if (parsed.response) {
    return parsed.response;
  }

  const { decision, expectedContentSha256, note } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.certificate.findUnique({ where: { id } });
      if (!existing) {
        return { kind: "NOT_FOUND" as const };
      }

      const recomputedHash = computeCertificateContentSha256({
        title: existing.title,
        issuer: existing.issuer,
        issueDate: existing.issueDate,
        credentialCode: existing.credentialCode,
        credentialUrl: existing.credentialUrl,
        evidenceFileSha256: existing.evidenceFileSha256,
      }).toLowerCase();

      if (existing.contentSha256.toLowerCase() !== recomputedHash) {
        return { kind: "HASH_CORRUPTED" as const };
      }

      if (expectedContentSha256 !== recomputedHash) {
        return { kind: "HASH_MISMATCH" as const };
      }

      const isVerified = decision === "VERIFIED";
      const finalNote =
        note ??
        (isVerified
          ? "Đã đối chiếu minh chứng gốc và khóa mã SHA-256."
          : null);

      await tx.certificate.update({
        where: { id },
        data: {
          status: decision,
          verifiedSha256: isVerified ? recomputedHash : null,
          verifiedById: session.sub,
          verifiedAt: new Date(),
          verifierNote: finalNote,
        },
      });

      await tx.verificationLog.create({
        data: {
          certificateId: id,
          actorId: session.sub,
          action: decision,
          previousHash: existing.verifiedSha256 ?? existing.contentSha256,
          newHash: recomputedHash,
          note:
            note ??
            (isVerified
              ? "Verifier xác nhận hợp lệ và khóa mã SHA-256."
              : null),
        },
      });

      const updatedCertificate = await tx.certificate.findUnique({
        where: { id },
        include: {
          verifiedBy: {
            select: { id: true, fullName: true, email: true },
          },
          verificationLogs: {
            orderBy: { createdAt: "desc" },
            take: 10,
            include: {
              actor: {
                select: { id: true, fullName: true, email: true, role: true },
              },
            },
          },
        },
      });

      return { kind: "OK" as const, certificate: updatedCertificate };
    });

    if (result.kind === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Không tìm thấy chứng chỉ cần xác thực." },
        { status: 404 },
      );
    }

    if (result.kind === "HASH_CORRUPTED") {
      return NextResponse.json(
        {
          error:
            "Phát hiện sai lệch mã băm SHA-256 trong CSDL so với nội dung chứng chỉ. Không thể phê duyệt.",
        },
        { status: 409 },
      );
    }

    if (result.kind === "HASH_MISMATCH") {
      return NextResponse.json(
        {
          error:
            "Nội dung chứng chỉ đã thay đổi trước khi bạn bấm duyệt. Vui lòng làm mới danh sách và đối chiếu lại.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json(
      {
        data: result.certificate
          ? { ...result.certificate, integrityValid: true }
          : null,
        message:
          decision === "VERIFIED"
            ? "Đã xác thực minh chứng và khóa mã SHA-256 thành công."
            : "Đã từ chối minh chứng và lưu nhật ký xác thực.",
      },
      { status: 200 },
    );
  } catch (error) {
    return handlePrismaError(
      error,
      "Không thể xử lý yêu cầu xác thực chứng chỉ M5.",
    );
  }
}
