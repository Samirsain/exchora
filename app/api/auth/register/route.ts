import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import { registerSchema } from "@/lib/validations/schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { generateRandomToken, hashToken } from "@/lib/security/crypto";
import { createUserSession } from "@/lib/auth/session";
import { createNotification, notifyAllAdmins } from "@/lib/notifications/service";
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
    const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
    if (!rl.allowed) {
      return jsonError("Too many registration attempts. Try again shortly.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const input = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      return jsonError("An account with this email already exists.", 409, "EMAIL_EXISTS");
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const rawVerifyToken = generateRandomToken(24);
    const verifyHash = hashToken(rawVerifyToken);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: input.name,
          email: input.email,
          phone: input.phone,
          passwordHash,
          role: "CUSTOMER",
          verificationStatus: "UNVERIFIED",
          accountStatus: "ACTIVE",
          termsAcceptedAt: new Date(),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          verificationStatus: true,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          userId: created.id,
          tokenHash: verifyHash,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      return created;
    });

    await createUserSession({
      user: { id: user.id, email: user.email, role: "CUSTOMER" },
      rememberMe: true,
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    await Promise.allSettled([
      createNotification({
        userId: user.id,
        email: user.email,
        title: "Welcome to Exchora",
        message: `Welcome to Exchora, ${user.name}! Your account is active. Add an INR bank beneficiary in your Profile or Exchange page to start exchanging USD to INR.`,
        type: "ACCOUNT",
      }),
      notifyAllAdmins({
        title: "New Customer Registered",
        message: `${user.name} (${user.email}) created a customer account.`,
      }),
    ]);

    return jsonOk(
      {
        user,
        verificationTokenHint:
          process.env.NODE_ENV !== "production" ? rawVerifyToken : undefined,
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}

