import { clearCurrentSessionCookie, getCurrentSession } from "@/lib/auth/session";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";
import { handleApiError, jsonOk, requireSameOriginOrThrow } from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    await clearCurrentSessionCookie();
    return jsonOk({ loggedOut: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function GET() {
  try {
    const user = await getCurrentSession();
    if (!user) {
      return jsonOk({ user: null, sessions: [] });
    }
    const sessions = isDatabaseConfigured()
      ? await prisma.userSession.findMany({
          where: { userId: user.id, revokedAt: null, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            userAgent: true,
            ipAddress: true,
            rememberMe: true,
            createdAt: true,
            expiresAt: true,
          },
        })
      : [];
    return jsonOk({ user, sessions });
  } catch (err) {
    return handleApiError(err);
  }
}

