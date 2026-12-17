import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { activitySchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const activities = await prisma.activity.findMany({
      orderBy: [{ year: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ data: activities }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách hoạt động M6.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, activitySchema);
  if (parsed.response) {
    return parsed.response;
  }

  try {
    const created = await prisma.activity.create({
      data: parsed.data,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm hoạt động M6.");
  }
}
