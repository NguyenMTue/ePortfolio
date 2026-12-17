import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { educationSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const educations = await prisma.education.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ data: educations }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách học vấn M2.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, educationSchema);
  if (parsed.response) {
    return parsed.response;
  }

  try {
    const created = await prisma.education.create({
      data: parsed.data,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm mốc học vấn M2.");
  }
}
