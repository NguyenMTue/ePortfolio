import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  validateIdParam,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { computeCertificateContentSha256 } from "@/lib/hash";
import { certificateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const invalidId = validateIdParam(id);
  if (invalidId) {
    return invalidId;
  }

  const parsed = await parseValidatedBody(request, certificateSchema);
  if (parsed.response) {
    return parsed.response;
  }

  const data = parsed.data;
  const newHash = computeCertificateContentSha256({
    title: data.title,
    issuer: data.issuer,
    issueDate: data.issueDate,
    credentialCode: data.credentialCode,
    credentialUrl: data.credentialUrl,
    evidenceFileSha256: data.evidenceFileSha256,
  });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.certificate.findUnique({ where: { id } });
      if (!existing) {
        return { notFound: true as const };
      }

      const existingIssueDate = existing.issueDate.toISOString().slice(0, 10);
      const auditedChanged =
        data.title !== existing.title ||
        data.issuer !== existing.issuer ||
        data.issueDate !== existingIssueDate ||
        (data.credentialCode ?? null) !== (existing.credentialCode ?? null) ||
        (data.credentialUrl ?? null) !== (existing.credentialUrl ?? null) ||
        (data.evidenceFileUrl ?? null) !== (existing.evidenceFileUrl ?? null) ||
        (data.evidenceFileSha256 ?? null) !== (existing.evidenceFileSha256 ?? null) ||
        newHash !== existing.contentSha256;

      const wasVerified = existing.status === "VERIFIED";

      const existingTriggerLogs =
        wasVerified && auditedChanged
          ? await tx.verificationLog.findMany({
              where: {
                certificateId: id,
                action: "EDITED_RESET_PENDING",
                actorId: null,
              },
              select: { id: true },
            })
          : [];

      const updated = await tx.certificate.update({
        where: { id },
        data: {
          title: data.title,
          issuer: data.issuer,
          issueDate: new Date(data.issueDate),
          credentialCode: data.credentialCode,
          credentialUrl: data.credentialUrl,
          evidenceFileUrl: data.evidenceFileUrl,
          evidenceFileSha256: data.evidenceFileSha256,
          contentSha256: newHash,
          isPublished: data.isPublished,
          ...(auditedChanged
            ? {
                status: "PENDING" as const,
                verifiedSha256: null,
                verifiedById: null,
                verifiedAt: null,
                verifierNote: wasVerified
                  ? "Tự động đặt lại PENDING do nội dung chứng chỉ bị chỉnh sửa sau khi đã xác thực."
                  : null,
              }
            : {}),
        },
      });

      if (wasVerified && auditedChanged) {
        const triggerLog = await tx.verificationLog.findFirst({
          where: {
            certificateId: id,
            action: "EDITED_RESET_PENDING",
            actorId: null,
            id: { notIn: existingTriggerLogs.map((row) => row.id) },
          },
          orderBy: { createdAt: "desc" },
        });

        if (triggerLog) {
          await tx.verificationLog.update({
            where: { id: triggerLog.id },
            data: { actorId: auth.session.sub },
          });
        } else {
          await tx.verificationLog.create({
            data: {
              certificateId: id,
              actorId: auth.session.sub,
              action: "EDITED_RESET_PENDING",
              previousHash: existing.verifiedSha256 ?? existing.contentSha256,
              newHash,
              note: "Admin chỉnh sửa chứng chỉ đã duyệt; hệ thống tự động đặt lại về PENDING.",
            },
          });
        }
      } else if (auditedChanged) {
        await tx.verificationLog.create({
          data: {
            certificateId: id,
            actorId: auth.session.sub,
            action: "SUBMITTED",
            previousHash: existing.contentSha256,
            newHash,
            note: "Admin cập nhật nội dung minh chứng và tính lại mã SHA-256.",
          },
        });
      }

      return {
        notFound: false as const,
        updated,
        resetToPending: wasVerified && auditedChanged,
      };
    });

    if (result.notFound) {
      return NextResponse.json(
        { error: "Không tìm thấy chứng chỉ cần cập nhật." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { data: result.updated, resetToPending: result.resetToPending },
      { status: 200 },
    );
  } catch (error) {
    return handlePrismaError(error, "Không thể cập nhật chứng chỉ M5.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const { id } = await context.params;
  const invalidId = validateIdParam(id);
  if (invalidId) {
    return invalidId;
  }

  try {
    await prisma.certificate.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể xóa chứng chỉ M5.");
  }
}
