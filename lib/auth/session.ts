import { cookies, headers } from "next/headers";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { generateRandomToken, hashToken } from "@/lib/security/crypto";
import {
  SESSION_COOKIE_NAME,
  signSessionJwt,
  verifySessionJwt,
  type SessionTokenPayload,
} from "@/lib/auth/jwt";

export { SESSION_COOKIE_NAME, signSessionJwt, verifySessionJwt, type SessionTokenPayload };

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  verificationStatus: string;
  accountStatus: string;
  twoFactorEnabled: boolean;
  sessionId: string;
}

export async function createUserSession(params: {
  user: {
    id: string;
    email: string;
    role: "CUSTOMER" | "ADMIN";
  };
  rememberMe: boolean;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const maxAgeSeconds =
    params.user.role === "ADMIN"
      ? 12 * 60 * 60
      : params.rememberMe
        ? 30 * 24 * 60 * 60
        : 24 * 60 * 60;

  const rawSessionToken = generateRandomToken(32);
  const tokenHash = hashToken(rawSessionToken);
  const expiresAt = new Date(Date.now() + maxAgeSeconds * 1000);

  const session = await prisma.userSession.create({
    data: {
      userId: params.user.id,
      tokenHash,
      userAgent: params.userAgent ?? null,
      ipAddress: params.ipAddress ?? null,
      rememberMe: params.rememberMe,
      expiresAt,
    },
  });

  await prisma.user.update({
    where: { id: params.user.id },
    data: { lastLoginAt: new Date() },
  });

  const jwt = await signSessionJwt(
    {
      sub: params.user.id,
      sid: session.id,
      role: params.user.role,
      email: params.user.email,
    },
    maxAgeSeconds
  );

  const hdrs = await headers();
  const forwardedProto = hdrs.get("x-forwarded-proto");
  const origin = hdrs.get("origin");
  const isHttps =
    forwardedProto === "https" ||
    origin?.startsWith("https://") ||
    (!origin && !forwardedProto && process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://") === true);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: params.rememberMe || params.user.role === "CUSTOMER" ? expiresAt : undefined,
  });

  return { token: jwt, expiresAt };
}

export async function getCurrentSession(): Promise<AuthenticatedUser | null> {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  const claims = await verifySessionJwt(rawCookie);
  if (!claims) return null;

  const session = await prisma.userSession.findUnique({
    where: { id: claims.sid },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          verificationStatus: true,
          accountStatus: true,
          twoFactorEnabled: true,
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt <= new Date()) {
    return null;
  }

  if (session.user.accountStatus === "SUSPENDED") {
    return null;
  }

  return {
    ...session.user,
    sessionId: session.id,
  };
}

export async function requireAuth(): Promise<AuthenticatedUser> {
  const user = await getCurrentSession();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}

export async function requireAdmin(): Promise<AuthenticatedUser> {
  const user = await requireAuth();
  if (user.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function clearCurrentSessionCookie() {
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto") === "https" ||
    hdrs.get("origin")?.startsWith("https://") ||
    false;

  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawCookie && isDatabaseConfigured()) {
    const claims = await verifySessionJwt(rawCookie);
    if (claims) {
      await prisma.userSession
        .updateMany({
          where: { id: claims.sid, revokedAt: null },
          data: { revokedAt: new Date() },
        })
        .catch(() => null);
    }
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
}
