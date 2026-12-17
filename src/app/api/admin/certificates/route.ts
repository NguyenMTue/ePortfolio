import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { computeCertificateContentSha256 } from "@/lib/hash";
import { certificateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const certificates = await prisma.certificate.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        verifiedBy: {
          select: { id: true, fullName: true, email: true },
        },
        verificationLogs: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            actor: {
              select: { id: true, fullName: true, email: true, role: true },
            },
          },
        },
      },
    });
    return NextResponse.json({ data: certificates }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách chứng chỉ M5.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, certificateSchema);
  if (parsed.response) {
    return parsed.response;
  }

  const data = parsed.data;
  const contentSha256 = computeCertificateContentSha256({
    title: data.title,
    issuer: data.issuer,
    issueDate: data.issueDate,
    credentialCode: data.credentialCode,
    credentialUrl: data.credentialUrl,
    evidenceFileSha256: data.evidenceFileSha256,
  });

  try {
    const created = await prisma.$transaction(async (tx) => {
      const cert = await tx.certificate.create({
        data: {
          title: data.title,
          issuer: data.issuer,
          issueDate: new Date(data.issueDate),
          credentialCode: data.credentialCode,
          credentialUrl: data.credentialUrl,
          evidenceFileUrl: data.evidenceFileUrl,
          evidenceFileSha256: data.evidenceFileSha256,
          contentSha256,
          verifiedSha256: null,
          status: "PENDING",
          verifiedById: null,
          verifiedAt: null,
          verifierNote: null,
          isPublished: data.isPublished,
        },
      });

      await tx.verificationLog.create({
        data: {
          certificateId: cert.id,
          actorId: auth.session.sub,
          action: "SUBMITTED",
          newHash: contentSha256,
          note: "Admin tạo mới minh chứng và tính mã SHA-256 ở trạng thái PENDING.",
        },
      });

      return cert;
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm chứng chỉ M5.");
  }
}
