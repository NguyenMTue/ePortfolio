import type { VerificationStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { handlePrismaError } from "@/lib/admin-api";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { computeCertificateContentSha256 } from "@/lib/hash";

export const dynamic = "force-dynamic";

const ALLOWED_STATUS_FILTERS = new Set([
  "ALL",
  "PENDING",
  "VERIFIED",
  "REJECTED",
]);

export async function GET(request: Request) {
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
      { error: "Chỉ tài khoản VERIFIER mới có quyền truy cập API xác thực." },
      { status: 403 },
    );
  }

  const { searchParams } = new URL(request.url);
  const rawStatus = (searchParams.get("status") ?? "ALL").trim().toUpperCase();
  if (!ALLOWED_STATUS_FILTERS.has(rawStatus)) {
    return NextResponse.json(
      {
        error:
          "Tham số lọc status không hợp lệ (chỉ hỗ trợ PENDING, VERIFIED, REJECTED, ALL).",
      },
      { status: 400 },
    );
  }

  try {
    const whereClause =
      rawStatus === "ALL"
        ? undefined
        : { status: rawStatus as VerificationStatus };

    const [certificates, pending, verified, rejected] = await Promise.all([
      prisma.certificate.findMany({
        where: whereClause,
        orderBy: [{ updatedAt: "desc" }, { createdAt: "desc" }],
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
      }),
      prisma.certificate.count({ where: { status: "PENDING" } }),
      prisma.certificate.count({ where: { status: "VERIFIED" } }),
      prisma.certificate.count({ where: { status: "REJECTED" } }),
    ]);

    const items = certificates.map((cert) => {
      const recomputedSha256 = computeCertificateContentSha256({
        title: cert.title,
        issuer: cert.issuer,
        issueDate: cert.issueDate,
        credentialCode: cert.credentialCode,
        credentialUrl: cert.credentialUrl,
        evidenceFileSha256: cert.evidenceFileSha256,
      });

      const integrityValid =
        cert.contentSha256.toLowerCase() === recomputedSha256.toLowerCase() &&
        (cert.status !== "VERIFIED" ||
          cert.verifiedSha256?.toLowerCase() ===
            cert.contentSha256.toLowerCase());

      return {
        ...cert,
        integrityValid,
      };
    });

    return NextResponse.json(
      {
        data: items,
        counts: {
          pending,
          verified,
          rejected,
          total: pending + verified + rejected,
        },
      },
      { status: 200 },
    );
  } catch (error) {
    return handlePrismaError(
      error,
      "Không thể tải danh sách minh chứng M5 cho Verifier.",
    );
  }
}
