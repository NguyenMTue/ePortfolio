import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  slugify,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { projectSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const projects = await prisma.project.findMany({
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ data: projects }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách dự án M4.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, projectSchema);
  if (parsed.response) {
    return parsed.response;
  }

  const slug = slugify(parsed.data.slug ?? parsed.data.title);
  if (!slug) {
    return NextResponse.json(
      { error: "Slug không hợp lệ hoặc không thể tạo từ tên dự án." },
      { status: 400 },
    );
  }

  try {
    const created = await prisma.project.create({
      data: {
        ...parsed.data,
        slug,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm dự án M4.");
  }
}
