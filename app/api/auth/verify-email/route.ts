import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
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
    const session = await requireAuth();
    const body = await request.json();

    if (body.action === "resend") {
      const rawToken = generateRandomToken(24);
      await prisma.emailVerificationToken.create({
        data: {
          userId: session.id,
          tokenHash: hashToken(rawToken),
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });
      await createNotification({
        userId: session.id,
        email: session.email,
        title: "Email Verification Token",
        message: `Use verification token ${rawToken} to verify your email address.`,
        type: "ACCOUNT",
      });
      return jsonOk({
        sent: true,
        verificationTokenHint:
          process.env.NODE_ENV !== "production" ? rawToken : undefined,
      });
    }

    const token = z.string().min(16).parse(body.token);
    const tokenHash = hashToken(token);
    const record = await prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
    });

    if (
      !record ||
      record.userId !== session.id ||
      record.usedAt ||
      record.expiresAt <= new Date()
    ) {
      return jsonError("Verification token is invalid or expired.", 400);
    }

    await prisma.$transaction([
      prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: session.id },
        data: {
          emailVerifiedAt: new Date(),
          verificationStatus:
            session.verificationStatus === "UNVERIFIED"
              ? "EMAIL_VERIFIED"
              : undefined,
        },
      }),
    ]);

    return jsonOk({ verified: true });
  } catch (err) {
    return handleApiError(err);
  }
}

