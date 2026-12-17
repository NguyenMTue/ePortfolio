import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  slugify,
  validateIdParam,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { projectSchema } from "@/lib/validators";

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
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...parsed.data,
        slug,
      },
    });
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể cập nhật dự án M4.");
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
    await prisma.project.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể xóa dự án M4.");
  }
}
