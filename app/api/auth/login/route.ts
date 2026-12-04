import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";
import { loginSchema } from "@/lib/validations/schemas";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
import { decryptSensitive, hashToken } from "@/lib/security/crypto";
import { verifyTotpCode } from "@/lib/auth/totp";
import { createUserSession } from "@/lib/auth/session";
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
    const input = loginSchema.parse(body);

    const rl = checkRateLimit(`login:${ip}:${input.email}`, 12, 60_000);
    if (!rl.allowed) {
      return jsonError("Too many login attempts. Please wait one minute.", 429, "RATE_LIMITED");
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: input.email }, { username: input.email }],
      },
    });

    if (!user) {
      return jsonError("Invalid user ID/email or password.", 401, "INVALID_CREDENTIALS");
    }

    const validPassword = await bcrypt.compare(input.password, user.passwordHash);
    if (!validPassword) {
      return jsonError("Invalid user ID/email or password.", 401, "INVALID_CREDENTIALS");
    }

    if (user.accountStatus === "SUSPENDED") {
      return jsonError(
        "Your account has been suspended. Please contact Exchora compliance support.",
        403,
        "ACCOUNT_SUSPENDED"
      );
    }

    if (body.portal === "ADMIN" && user.role !== "ADMIN") {
      return jsonError(
        "This account does not have administrator privileges.",
        403,
        "ADMIN_REQUIRED"
      );
    }

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      if (!input.totpCode) {
        return jsonError(
          "Two-factor authentication code is required.",
          401,
          "TWO_FACTOR_REQUIRED"
        );
      }

      const secret = decryptSensitive(user.twoFactorSecret);
      const validTotp = verifyTotpCode(secret, input.totpCode);
      if (!validTotp) {
        const backupHash = hashToken(input.totpCode.trim().toUpperCase());
        const backupIdx = user.twoFactorBackupCodes.indexOf(backupHash);
        if (backupIdx === -1) {
          return jsonError("Invalid two-factor verification code.", 401, "INVALID_TOTP");
        }
        const remaining = [...user.twoFactorBackupCodes];
        remaining.splice(backupIdx, 1);
        await prisma.user.update({
          where: { id: user.id },
          data: { twoFactorBackupCodes: remaining },
        });
      }
    }

    await createUserSession({
      user: { id: user.id, email: user.email, role: user.role },
      rememberMe: input.rememberMe ?? false,
      userAgent: request.headers.get("user-agent"),
      ipAddress: ip,
    });

    if (user.role === "ADMIN") {
      await prisma.adminActivityLog.create({
        data: {
          adminId: user.id,
          action: "ADMIN_LOGIN",
          entityType: "UserSession",
          entityId: user.id,
          ipAddress: ip,
        },
      });
    }

    return jsonOk({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        verificationStatus: user.verificationStatus,
      },
      redirectTo: user.role === "ADMIN" ? "/admin" : "/dashboard",
    });
  } catch (err) {
    return handleApiError(err);
  }
}

