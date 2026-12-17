import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  slugify,
  validateIdParam,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { postSchema } from "@/lib/validators";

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

  const parsed = await parseValidatedBody(request, postSchema);
  if (parsed.response) {
    return parsed.response;
  }

  const data = parsed.data;
  const slug = slugify(data.slug ?? data.title);
  if (!slug) {
    return NextResponse.json(
      { error: "Slug không hợp lệ hoặc không thể tạo từ tiêu đề bài viết." },
      { status: 400 },
    );
  }

  try {
    const existing = await prisma.post.findUnique({
      where: { id },
      select: { publishedAt: true },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy bài viết cần cập nhật." },
        { status: 404 },
      );
    }

    const publishedAt = !data.isPublished
      ? null
      : data.publishedAt
        ? new Date(data.publishedAt)
        : (existing.publishedAt ?? new Date());

    const updated = await prisma.post.update({
      where: { id },
      data: {
        slug,
        title: data.title,
        excerpt: data.excerpt,
        contentMd: data.contentMd,
        coverUrl: data.coverUrl,
        tags: data.tags,
        isPublished: data.isPublished,
        publishedAt,
      },
    });
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể cập nhật bài viết M7.");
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
    await prisma.post.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể xóa bài viết M7.");
  }
}
