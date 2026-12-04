import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validations/schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { generateRandomToken, hashToken } from "@/lib/security/crypto";
import { createNotification } from "@/lib/notifications/service";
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

    const ip = getClientIp(request);
    const body = await request.json();

    if (body.action === "reset") {
      const input = resetPasswordSchema.parse(body);
      const tokenHash = hashToken(input.token);

      const tokenRecord = await prisma.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt <= new Date()) {
        return jsonError("Reset token is invalid or expired.", 400, "INVALID_TOKEN");
      }

      const passwordHash = await bcrypt.hash(input.password, 12);

      await prisma.$transaction([
        prisma.user.update({
          where: { id: tokenRecord.userId },
          data: { passwordHash },
        }),
        prisma.passwordResetToken.update({
          where: { id: tokenRecord.id },
          data: { usedAt: new Date() },
        }),
        prisma.userSession.updateMany({
          where: { userId: tokenRecord.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        }),
      ]);

      return jsonOk({ reset: true });
    }

    const input = forgotPasswordSchema.parse(body);
    const rl = checkRateLimit(`forgot:${ip}:${input.email}`, 5, 60_000);
    if (!rl.allowed) {
      return jsonError("Too many reset requests. Please try later.", 429, "RATE_LIMITED");
    }

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true, email: true, name: true },
    });

    let devToken: string | undefined;
    if (user) {
      const rawToken = generateRandomToken(24);
      devToken = process.env.NODE_ENV !== "production" ? rawToken : undefined;
      await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      await createNotification({
        userId: user.id,
        email: user.email,
        title: "Password Reset Requested",
        message: `A password reset was requested for your Exchora account. Use your reset link within 60 minutes. Token: ${rawToken}`,
        type: "ACCOUNT",
      });
    }

    return jsonOk({
      sent: true,
      devResetToken: devToken,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

