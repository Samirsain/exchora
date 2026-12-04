import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { createExchangeRequestSchema } from "@/lib/validations/schemas";
import { createExchangeRequestRecord } from "@/lib/exchange/service";
import { checkRateLimit, getClientIp } from "@/lib/security/rate-limit";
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

    const requests = await prisma.exchangeRequest.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      include: {
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        payouts: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    return jsonOk({ requests });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();

    if (session.accountStatus !== "ACTIVE") {
      return jsonError(
        "Your account is restricted from submitting new exchange requests.",
        403
      );
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`req-create:${session.id}:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return jsonError("Rate limit reached. Please wait before creating another request.", 429);
    }

    const body = await request.json();
    const input = createExchangeRequestSchema.parse(body);

    let beneficiaryId = input.beneficiaryId ?? null;
    let beneficiarySnapshot: Record<string, string | null> | null = null;

    if (beneficiaryId) {
      const beneficiary = await prisma.beneficiary.findFirst({
        where: { id: beneficiaryId, userId: session.id },
      });
      if (!beneficiary) {
        return jsonError("Selected beneficiary bank account was not found.", 404);
      }
      beneficiarySnapshot = {
        accountHolderName: beneficiary.accountHolderName,
        bankName: beneficiary.bankName,
        accountNumberMasked: beneficiary.accountNumberMasked,
        ifscCode: beneficiary.ifscCode,
        upiId: beneficiary.upiId,
      };
    } else if (input.newBeneficiary) {
      const masked = maskAccountNumber(input.newBeneficiary.accountNumber);
      const encrypted = encryptSensitive(input.newBeneficiary.accountNumber);
      const createdBen = await prisma.beneficiary.create({
        data: {
          userId: session.id,
          accountHolderName: input.newBeneficiary.accountHolderName,
          bankName: input.newBeneficiary.bankName,
          accountNumberMasked: masked,
          accountNumberEncrypted: encrypted,
          ifscCode: input.newBeneficiary.ifscCode,
          upiId: input.newBeneficiary.upiId || null,
          isDefault: input.newBeneficiary.isDefault ?? false,
        },
      });
      beneficiaryId = createdBen.id;
      beneficiarySnapshot = {
        accountHolderName: createdBen.accountHolderName,
        bankName: createdBen.bankName,
        accountNumberMasked: createdBen.accountNumberMasked,
        ifscCode: createdBen.ifscCode,
        upiId: createdBen.upiId,
      };
    }

    const created = await createExchangeRequestRecord({
      userId: session.id,
      userEmail: session.email,
      userName: session.name,
      usdAmount: input.usdAmount,
      beneficiaryId,
      beneficiarySnapshot,
      customerNote: input.customerNote,
      submitImmediately: input.submitImmediately,
      idempotencyKey: input.idempotencyKey,
    });

    return jsonOk({ request: created }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

