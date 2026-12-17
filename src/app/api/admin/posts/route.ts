import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  slugify,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { postSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const posts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ data: posts }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải danh sách bài viết M7.");
  }
}

export async function POST(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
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

  const publishedAt = data.isPublished
    ? data.publishedAt
      ? new Date(data.publishedAt)
      : new Date()
    : null;

  try {
    const created = await prisma.post.create({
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
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    return handlePrismaError(error, "Không thể thêm bài viết M7.");
  }
}
