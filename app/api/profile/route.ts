import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import {
  changePasswordSchema,
  profileUpdateSchema,
} from "@/lib/validations/schemas";
import { notifyAllAdmins } from "@/lib/notifications/service";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function GET() {
  try {
    requireDatabaseOrThrow();
    const session = await requireAuth();

    const [user, kycRecords, sessions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          verificationStatus: true,
          accountStatus: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          twoFactorEnabled: true,
          createdAt: true,
        },
      }),
      prisma.kycRecord.findMany({
        where: { userId: session.id },
        orderBy: { submittedAt: "desc" },
        select: {
          id: true,
          documentType: true,
          documentNumberLast4: true,
          status: true,
          reviewNote: true,
          submittedAt: true,
          reviewedAt: true,
        },
      }),
      prisma.userSession.findMany({
        where: { userId: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          userAgent: true,
          ipAddress: true,
          rememberMe: true,
          createdAt: true,
          expiresAt: true,
        },
      }),
    ]);

    return jsonOk({ user, kycRecords, sessions });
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
    const input = profileUpdateSchema.parse(body);

    const updated = await prisma.user.update({
      where: { id: session.id },
      data: { name: input.name, phone: input.phone },
      select: { id: true, name: true, email: true, phone: true },
    });

    return jsonOk({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();
    const body = await request.json();

    if (body.action === "change_password") {
      const input = changePasswordSchema.parse(body);
      const user = await prisma.user.findUnique({
        where: { id: session.id },
        select: { passwordHash: true },
      });
      if (!user) return jsonError("User not found.", 404);

      const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!matches) {
        return jsonError("Current password is incorrect.", 400);
      }
      const nextHash = await bcrypt.hash(input.newPassword, 12);
      await prisma.user.update({
        where: { id: session.id },
        data: { passwordHash: nextHash },
      });
      return jsonOk({ updated: true });
    }

    if (body.action === "submit_kyc") {
      const kycSchema = z.object({
        documentType: z.string().trim().min(2).max(60),
        documentNumberLast4: z.string().trim().regex(/^[A-Za-z0-9]{4}$/, "Enter last 4 characters."),
        documentStoragePath: z.string().trim().min(5).max(500),
      });
      const input = kycSchema.parse(body);

      const kyc = await prisma.$transaction(async (tx) => {
        const rec = await tx.kycRecord.create({
          data: {
            userId: session.id,
            documentType: input.documentType,
            documentNumberLast4: input.documentNumberLast4.toUpperCase(),
            documentStoragePath: input.documentStoragePath,
            status: "KYC_PENDING",
          },
        });
        await tx.user.update({
          where: { id: session.id },
          data: { verificationStatus: "KYC_PENDING" },
        });
        return rec;
      });

      await notifyAllAdmins({
        title: "New KYC Verification Submission",
        message: `${session.name} (${session.email}) submitted ${input.documentType} verification.`,
      });

      return jsonOk({ kyc }, 201);
    }

    if (body.action === "revoke_session") {
      const sid = z.string().cuid().parse(body.sessionId);
      await prisma.userSession.updateMany({
        where: { id: sid, userId: session.id },
        data: { revokedAt: new Date() },
      });
      return jsonOk({ revoked: true });
    }

    return jsonError("Unsupported profile action.", 400);
  } catch (err) {
    return handleApiError(err);
  }
}

