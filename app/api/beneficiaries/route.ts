import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { beneficiarySchema } from "@/lib/validations/schemas";
import { encryptSensitive, maskAccountNumber } from "@/lib/security/crypto";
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

    const beneficiaries = await prisma.beneficiary.findMany({
      where: { userId: session.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        accountHolderName: true,
        bankName: true,
        accountNumberMasked: true,
        ifscCode: true,
        upiId: true,
        isDefault: true,
        createdAt: true,
      },
    });

    return jsonOk({ beneficiaries });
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
    const input = beneficiarySchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.beneficiary.updateMany({
          where: { userId: session.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.beneficiary.create({
        data: {
          userId: session.id,
          accountHolderName: input.accountHolderName,
          bankName: input.bankName,
          accountNumberMasked: maskAccountNumber(input.accountNumber),
          accountNumberEncrypted: encryptSensitive(input.accountNumber),
          ifscCode: input.ifscCode,
          upiId: input.upiId || null,
          isDefault: input.isDefault ?? false,
        },
        select: {
          id: true,
          accountHolderName: true,
          bankName: true,
          accountNumberMasked: true,
          ifscCode: true,
          upiId: true,
          isDefault: true,
          createdAt: true,
        },
      });
    });

    return jsonOk({ beneficiary: created }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();

    const url = new URL(request.url);
    const id = z.string().cuid().parse(url.searchParams.get("id"));

    const existing = await prisma.beneficiary.findFirst({
      where: { id, userId: session.id },
    });
    if (!existing) {
      return jsonError("Beneficiary not found.", 404);
    }

    await prisma.beneficiary.delete({ where: { id } });
    return jsonOk({ deleted: true });
  } catch (err) {
    return handleApiError(err);
  }
}

