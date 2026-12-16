import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  type SessionPayload,
  type SessionRole,
  verifySessionToken,
} from "@/lib/session";

export const BCRYPT_COST = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export async function verifyPassword(
  plain: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plain, passwordHash);
}

export async function getCurrentSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return null;
  }

  if (process.env.DATABASE_URL) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: session.sub },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
        },
      });

      if (!user || !user.isActive || user.role !== session.role) {
        return null;
      }

      return {
        sub: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      };
    } catch {
      return null;
    }
  }

  return session;
}

export async function requireRole(
  allowedRoles: SessionRole[],
): Promise<SessionPayload | null> {
  const session = await getCurrentSession();
  if (!session || !allowedRoles.includes(session.role)) {
    return null;
  }
  return session;
}
