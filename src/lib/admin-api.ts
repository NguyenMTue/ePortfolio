import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { getCurrentSession } from "@/lib/auth";
import type { SessionPayload } from "@/lib/session";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type AdminAuthResult =
  | { session: SessionPayload; response?: never }
  | { session?: never; response: NextResponse };

export async function requireAdminApi(): Promise<AdminAuthResult> {
  if (!process.env.DATABASE_URL) {
    return {
      response: NextResponse.json(
        { error: "Hệ thống chưa cấu hình DATABASE_URL." },
        { status: 503 },
      ),
    };
  }

  const session = await getCurrentSession();
  if (!session) {
    return {
      response: NextResponse.json(
        { error: "Phiên đăng nhập không hợp lệ hoặc đã hết hạn." },
        { status: 401 },
      ),
    };
  }

  if (session.role !== "ADMIN") {
    return {
      response: NextResponse.json(
        { error: "Bạn không có quyền quản trị." },
        { status: 403 },
      ),
    };
  }

  return { session };
}

export async function parseJsonBody(
  request: Request,
): Promise<{ data: unknown; response?: never } | { data?: never; response: NextResponse }> {
  try {
    const data: unknown = await request.json();
    return { data };
  } catch {
    return {
      response: NextResponse.json(
        { error: "Dữ liệu gửi lên không đúng định dạng JSON." },
        { status: 400 },
      ),
    };
  }
}

export async function parseValidatedBody<TSchema extends z.ZodTypeAny>(
  request: Request,
  schema: TSchema,
): Promise<
  | { data: z.output<TSchema>; response?: never }
  | { data?: never; response: NextResponse }
> {
  const bodyResult = await parseJsonBody(request);
  if (bodyResult.response) {
    return { response: bodyResult.response };
  }

  const parsed = schema.safeParse(bodyResult.data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      response: NextResponse.json(
        {
          error: firstIssue?.message ?? "Dữ liệu đầu vào không hợp lệ.",
          issues: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 },
      ),
    };
  }

  return { data: parsed.data };
}

export function isValidUuid(id: string): boolean {
  return UUID_REGEX.test(id.trim());
}

export function validateIdParam(id: string): NextResponse | null {
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "ID không đúng định dạng UUID." },
      { status: 400 },
    );
  }
  return null;
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function handlePrismaError(
  error: unknown,
  fallbackMessage: string,
): NextResponse {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Dữ liệu bị trùng lặp (ví dụ: slug đã tồn tại)." },
        { status: 409 },
      );
    }
    if (error.code === "P2025") {
      return NextResponse.json(
        { error: "Không tìm thấy bản ghi cần thao tác." },
        { status: 404 },
      );
    }
  }

  console.error(
    "[admin-api]",
    fallbackMessage,
    error instanceof Error ? error.message : String(error),
  );

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
