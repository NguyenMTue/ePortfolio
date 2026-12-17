import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "eportfolio_session";

export type SessionRole = "ADMIN" | "VERIFIER";

export interface SessionPayload {
  sub: string;
  email: string;
  fullName: string;
  role: SessionRole;
}

function getJwtSecretBytes(): Uint8Array | null {
  const secret = process.env.AUTH_JWT_SECRET;
  if (!secret || secret.trim().length < 16) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const secret = getJwtSecretBytes();
  if (!secret) {
    throw new Error(
      "AUTH_JWT_SECRET is missing or shorter than 16 characters.",
    );
  }

  return new SignJWT({
    email: payload.email,
    fullName: payload.fullName,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  if (!token) {
    return null;
  }
  const secret = getJwtSecretBytes();
  if (!secret) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const sub = payload.sub;
    const email = payload.email;
    const fullName = payload.fullName;
    const role = payload.role;

    if (
      typeof sub !== "string" ||
      typeof email !== "string" ||
      typeof fullName !== "string" ||
      (role !== "ADMIN" && role !== "VERIFIER")
    ) {
      return null;
    }

    return { sub, email, fullName, role };
  } catch {
    return null;
  }
}

function shouldUseSecureCookie(): boolean {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().toLowerCase();
  if (siteUrl?.startsWith("http://")) {
    return false;
  }
  if (siteUrl?.startsWith("https://")) {
    return true;
  }
  return process.env.NODE_ENV === "production";
}

export function getSessionCookieOptions(maxAgeSeconds = 60 * 60 * 24 * 7) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
