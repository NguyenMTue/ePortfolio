import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSessionToken,
} from "@/lib/session";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ.").toLowerCase(),
  password: z.string().min(1, "Vui lòng nhập mật khẩu."),
});

export async function POST(request: Request) {
  if (!process.env.DATABASE_URL || !process.env.AUTH_JWT_SECRET) {
    return NextResponse.json(
      { error: "Hệ thống chưa cấu hình DATABASE_URL hoặc AUTH_JWT_SECRET." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không đúng định dạng JSON." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập không hợp lệ." },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        passwordHash: true,
        fullName: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không đúng." },
        { status: 401 },
      );
    }

    const passwordValid = await verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không đúng." },
        { status: 401 },
      );
    }

    const token = await signSessionToken({
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });

    const redirectTo = user.role === "ADMIN" ? "/admin" : "/verifier";
    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        redirectTo,
      },
      { status: 200 },
    );

    response.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    return response;
  } catch {
    return NextResponse.json(
      { error: "Không thể xác thực tài khoản lúc này." },
      { status: 500 },
    );
  }
}
