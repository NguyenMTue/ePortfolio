import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value ?? "";
  const session = token ? await verifySessionToken(token) : null;

  if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
    if (!session) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để tiếp tục." },
        { status: 401 },
      );
    }
    if (session.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Bạn không có quyền quản trị." },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/api/verifier" || pathname.startsWith("/api/verifier/")) {
    if (!session) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập để tiếp tục." },
        { status: 401 },
      );
    }
    if (session.role !== "VERIFIER") {
      return NextResponse.json(
        { error: "Chỉ tài khoản VERIFIER mới có quyền truy cập API xác thực." },
        { status: 403 },
      );
    }
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl, 307);
    }
    if (session.role !== "ADMIN") {
      const verifierUrl = new URL("/verifier", request.url);
      verifierUrl.searchParams.set("error", "forbidden");
      return NextResponse.redirect(verifierUrl, 307);
    }
    return NextResponse.next();
  }

  if (pathname === "/verifier" || pathname.startsWith("/verifier/")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl, 307);
    }
    if (session.role !== "VERIFIER") {
      const adminUrl = new URL("/admin", request.url);
      adminUrl.searchParams.set("error", "forbidden");
      return NextResponse.redirect(adminUrl, 307);
    }
    return NextResponse.next();
  }

  if (pathname === "/login" && session) {
    const targetPath = session.role === "ADMIN" ? "/admin" : "/verifier";
    return NextResponse.redirect(new URL(targetPath, request.url), 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/api/admin/:path*",
    "/verifier/:path*",
    "/api/verifier/:path*",
    "/login",
  ],
};
