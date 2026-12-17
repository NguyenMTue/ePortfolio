import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { profileSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  try {
    const profile = await prisma.profile.findFirst({
      orderBy: { updatedAt: "desc" },
    });
    return NextResponse.json({ data: profile }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể tải thông tin hồ sơ M1.");
  }
}

export async function PUT(request: Request) {
  const auth = await requireAdminApi();
  if (auth.response) {
    return auth.response;
  }

  const parsed = await parseValidatedBody(request, profileSchema);
  if (parsed.response) {
    return parsed.response;
  }

  try {
    const existing = await prisma.profile.findFirst({
      select: { id: true },
      orderBy: { updatedAt: "desc" },
    });

    const profile = existing
      ? await prisma.profile.update({
          where: { id: existing.id },
          data: parsed.data,
        })
      : await prisma.profile.create({
          data: parsed.data,
        });

    return NextResponse.json({ data: profile }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể cập nhật thông tin hồ sơ M1.");
  }
}
