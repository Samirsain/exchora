import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import {
  handleApiError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET() {
  try {
    requireDatabaseOrThrow();
    const session = await requireAuth();

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: session.id },
        orderBy: { createdAt: "desc" },
        take: 40,
      }),
      prisma.notification.count({
        where: { userId: session.id, isRead: false },
      }),
    ]);

    return jsonOk({ notifications, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();

    const body = await request.json();
    if (body.markAll) {
      await prisma.notification.updateMany({
        where: { userId: session.id, isRead: false },
        data: { isRead: true },
      });
      return jsonOk({ updated: true });
    }

    const id = z.string().cuid().parse(body.id);
    await prisma.notification.updateMany({
      where: { id, userId: session.id },
      data: { isRead: true },
    });

    return jsonOk({ updated: true });
  } catch (err) {
    return handleApiError(err);
  }
}

