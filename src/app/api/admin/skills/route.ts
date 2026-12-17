import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { skillSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const skills = await prisma.skill.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ data: skills }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách kỹ năng M3.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, skillSchema);
  if (parsed.response) {
    return parsed.response;
  }

  try {
    const created = await prisma.skill.create({
      data: parsed.data,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm kỹ năng M3.");
  }
}
