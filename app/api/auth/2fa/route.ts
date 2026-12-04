import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { decryptSensitive, encryptSensitive } from "@/lib/security/crypto";
import {
  generateBackupCodes,
  generateTotpQrDataUrl,
  generateTotpSetup,
  verifyTotpCode,
} from "@/lib/auth/totp";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();

    const body = await request.json();
    const action = z.enum(["setup", "enable", "disable"]).parse(body.action);

    if (action === "setup") {
      const { base32Secret, otpauthUri } = generateTotpSetup(session.email);
      const qrDataUrl = await generateTotpQrDataUrl(otpauthUri);
      await prisma.user.update({
        where: { id: session.id },
        data: { twoFactorSecret: encryptSensitive(base32Secret) },
      });
      return jsonOk({ base32Secret, otpauthUri, qrDataUrl });
    }

    if (action === "enable") {
      const code = z.string().min(6).max(12).parse(body.code);
      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: { twoFactorSecret: true },
      });
      if (!user?.twoFactorSecret) {
        return jsonError("Generate a 2FA setup secret first.", 400);
      }
      const secret = decryptSensitive(user.twoFactorSecret);
      if (!verifyTotpCode(secret, code)) {
        return jsonError("Invalid authenticator verification code.", 400);
      }

      const backup = generateBackupCodes(8);
      await prisma.user.update({
        where: { id: session.id },
        data: {
          twoFactorEnabled: true,
          twoFactorBackupCodes: backup.hashed,
        },
      });
      if (session.role === "ADMIN") {
        await prisma.adminActivityLog.create({
          data: {
            adminId: session.id,
            action: "ENABLE_2FA",
            entityType: "User",
            entityId: session.id,
          },
        });
      }
      return jsonOk({ enabled: true, backupCodes: backup.plain });
    }

    // disable
    const code = z.string().min(6).max(12).parse(body.code);
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { twoFactorSecret: true, twoFactorEnabled: true },
    });
    if (!user?.twoFactorEnabled || !user.twoFactorSecret) {
      return jsonOk({ enabled: false });
    }
    const secret = decryptSensitive(user.twoFactorSecret);
    if (!verifyTotpCode(secret, code)) {
      return jsonError("Invalid 2FA code to disable protection.", 400);
    }

    await prisma.user.update({
      where: { id: session.id },
      data: {
        twoFactorEnabled: false,
        twoFactorSecret: null,
        twoFactorBackupCodes: [],
      },
    });
    if (session.role === "ADMIN") {
      await prisma.adminActivityLog.create({
        data: {
          adminId: session.id,
          action: "DISABLE_2FA",
          entityType: "User",
          entityId: session.id,
        },
      });
    }
    return jsonOk({ enabled: false });
  } catch (err) {
    return handleApiError(err);
  }
}

