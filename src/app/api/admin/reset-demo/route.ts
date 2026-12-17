import { NextResponse } from "next/server";
import { handlePrismaError, requireAdminApi } from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { resetAndSeedDemoContent } from "@/lib/demo-data";

export const dynamic = "force-dynamic";

export async function POST() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const counts = await resetAndSeedDemoContent(prisma);
    return NextResponse.json(
      {
        ok: true,
        message: "Đã khôi phục dữ liệu mẫu M1–M7.",
        counts,
      },
      { status: 200 },
    );
  } catch (error) {
    return handlePrismaError(error, "Không thể khôi phục dữ liệu mẫu M1–M7.");
  }
}
