import { NextResponse } from "next/server";
import {
  handlePrismaError,
  parseValidatedBody,
  requireAdminApi,
  validateIdParam,
} from "@/lib/admin-api";
import { prisma } from "@/lib/db";
import { educationSchema } from "@/lib/validators";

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

  const parsed = await parseValidatedBody(request, educationSchema);
  if (parsed.response) {
    return parsed.response;
  }

  try {
    const updated = await prisma.education.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ data: updated }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể cập nhật mốc học vấn M2.");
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
    await prisma.education.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (error) {
    return handlePrismaError(error, "Không thể xóa mốc học vấn M2.");
  }
}
