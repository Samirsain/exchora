import { revalidateTag } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { platformSettingsSchema } from "@/lib/validations/schemas";
import { getPlatformSettingsSafe } from "@/lib/exchange/service";
import { getClientIp } from "@/lib/security/rate-limit";
import {
  handleApiError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET() {
  try {
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const [settings, activityLogs, adminSessions, supportTickets] = await Promise.all([
      getPlatformSettingsSafe(),
      prisma.adminActivityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 40,
        include: { admin: { select: { name: true, email: true } } },
      }),
      prisma.userSession.findMany({
        where: { userId: admin.id, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          createdAt: true,
          expiresAt: true,
        },
      }),
      prisma.supportTicket.findMany({
        orderBy: { createdAt: "desc" },
        take: 25,
      }),
    ]);

    return jsonOk({
      settings,
      activityLogs,
      adminSessions,
      supportTickets,
      twoFactorEnabled: admin.twoFactorEnabled,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const body = await request.json();

    if (body.action === "revoke_admin_session") {
      const sid = z.string().cuid().parse(body.sessionId);
      await prisma.userSession.updateMany({
        where: { id: sid, userId: admin.id },
        data: { revokedAt: new Date() },
      });
      return jsonOk({ revoked: true });
    }

    if (body.action === "reply_ticket") {
      const ticketId = z.string().cuid().parse(body.ticketId);
      const status = z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).parse(body.status);
      const adminReply = z.string().trim().max(2000).optional().parse(body.adminReply);
      const ticket = await prisma.supportTicket.update({
        where: { id: ticketId },
        data: { status, adminReply },
      });
      return jsonOk({ ticket });
    }

    const input = platformSettingsSchema.parse(body);

    const updated = await prisma.$transaction(async (tx) => {
      const setting = await tx.platformSetting.upsert({
        where: { id: "default" },
        update: {
          ...input,
          updatedById: admin.id,
        },
        create: {
          id: "default",
          ...input,
          updatedById: admin.id,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "UPDATE_PLATFORM_SETTINGS",
          entityType: "PlatformSetting",
          entityId: "default",
          ipAddress: getClientIp(request),
          metadata: {
            siteName: input.siteName,
            exchangeServiceEnabled: input.exchangeServiceEnabled,
          },
        },
      });

      return setting;
    });

    revalidateTag("brand-settings", { expire: 0 });
    revalidateTag("exchange-rate", { expire: 0 });

    return jsonOk({ settings: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

