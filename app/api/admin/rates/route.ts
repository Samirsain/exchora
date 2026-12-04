import { revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { createExchangeRateSchema } from "@/lib/validations/schemas";
import { getClientIp } from "@/lib/security/rate-limit";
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
    await requireAdmin();

    const [rates, settings] = await Promise.all([
      prisma.exchangeRate.findMany({
        orderBy: [{ createdAt: "desc" }],
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
        },
        take: 50,
      }),
      prisma.platformSetting.findUnique({ where: { id: "default" } }),
    ]);

    return jsonOk({
      rates,
      exchangeServiceEnabled: settings?.exchangeServiceEnabled ?? true,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const admin = await requireAdmin();

    const body = await request.json();
    const input = createExchangeRateSchema.parse(body);

    const effectiveFrom = input.effectiveFrom ? new Date(input.effectiveFrom) : new Date();
    const expiresAt = input.expiresAt ? new Date(input.expiresAt) : null;
    if (expiresAt && expiresAt <= effectiveFrom) {
      return jsonError("Expiry date must be later than effective start date.", 400);
    }

    const isImmediate = effectiveFrom <= new Date();

    const created = await prisma.$transaction(async (tx) => {
      if (input.isActive && isImmediate) {
        await tx.exchangeRate.updateMany({
          where: {
            fromCurrency: "USD",
            toCurrency: "INR",
            isActive: true,
            effectiveFrom: { lte: new Date() },
          },
          data: { isActive: false },
        });
      }

      const rate = await tx.exchangeRate.create({
        data: {
          fromCurrency: "USD",
          toCurrency: "INR",
          rate: new Prisma.Decimal(input.rate.toFixed(4)),
          feeType: input.feeType,
          feeValue: new Prisma.Decimal(input.feeValue.toFixed(4)),
          minAmount: new Prisma.Decimal(input.minAmount.toFixed(2)),
          maxAmount: new Prisma.Decimal(input.maxAmount.toFixed(2)),
          effectiveFrom,
          expiresAt,
          isActive: input.isActive,
          isServiceEnabled: input.isServiceEnabled,
          internalNote: input.internalNote || null,
          createdById: admin.id,
        },
      });

      await tx.platformSetting.upsert({
        where: { id: "default" },
        update: { exchangeServiceEnabled: input.isServiceEnabled, updatedById: admin.id },
        create: {
          id: "default",
          exchangeServiceEnabled: input.isServiceEnabled,
          updatedById: admin.id,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "PUBLISH_EXCHANGE_RATE",
          entityType: "ExchangeRate",
          entityId: rate.id,
          ipAddress: getClientIp(request),
          metadata: {
            rate: rate.rate.toFixed(4),
            feeType: rate.feeType,
            feeValue: rate.feeValue.toFixed(4),
            effectiveFrom: rate.effectiveFrom.toISOString(),
          },
        },
      });

      return rate;
    });

    revalidateTag("exchange-rate", { expire: 0 });
    return jsonOk({ rate: created }, 201);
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
    const ip = getClientIp(request);

    if (typeof body.exchangeServiceEnabled === "boolean") {
      await prisma.$transaction([
        prisma.platformSetting.upsert({
          where: { id: "default" },
          update: {
            exchangeServiceEnabled: body.exchangeServiceEnabled,
            updatedById: admin.id,
          },
          create: {
            id: "default",
            exchangeServiceEnabled: body.exchangeServiceEnabled,
            updatedById: admin.id,
          },
        }),
        prisma.adminActivityLog.create({
          data: {
            adminId: admin.id,
            action: body.exchangeServiceEnabled
              ? "ENABLE_EXCHANGE_SERVICE"
              : "PAUSE_EXCHANGE_SERVICE",
            entityType: "PlatformSetting",
            entityId: "default",
            ipAddress: ip,
          },
        }),
      ]);
      revalidateTag("exchange-rate", { expire: 0 });
      return jsonOk({ exchangeServiceEnabled: body.exchangeServiceEnabled });
    }

    const rateId = z.string().cuid().parse(body.id);
    const isActive = z.boolean().parse(body.isActive);

    const updated = await prisma.$transaction(async (tx) => {
      if (isActive) {
        await tx.exchangeRate.updateMany({
          where: { fromCurrency: "USD", toCurrency: "INR", isActive: true },
          data: { isActive: false },
        });
      }
      const rec = await tx.exchangeRate.update({
        where: { id: rateId },
        data: { isActive },
      });
      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: isActive ? "ACTIVATE_EXCHANGE_RATE" : "DEACTIVATE_EXCHANGE_RATE",
          entityType: "ExchangeRate",
          entityId: rateId,
          ipAddress: ip,
        },
      });
      return rec;
    });

    revalidateTag("exchange-rate", { expire: 0 });
    return jsonOk({ rate: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

