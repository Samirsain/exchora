import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAuth } from "@/lib/auth/session";
import { submitPaymentSchema } from "@/lib/validations/schemas";
import { getPlatformSettingsSafe } from "@/lib/exchange/service";
import { createNotification, notifyAllAdmins } from "@/lib/notifications/service";
import {
  handleApiError,
  jsonError,
  jsonOk,
  requireDatabaseOrThrow,
  requireSameOriginOrThrow,
} from "@/lib/api/http";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    requireSameOriginOrThrow(request);
    requireDatabaseOrThrow();
    const session = await requireAuth();
    const { id } = await params;

    const body = await request.json();
    const input = submitPaymentSchema.parse(body);

    if (input.idempotencyKey) {
      const existingPayment = await prisma.payment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existingPayment) {
        return jsonOk({ payment: existingPayment });
      }
    }

    const reqRecord = await prisma.exchangeRequest.findUnique({
      where: { id },
    });

    if (!reqRecord || reqRecord.userId !== session.id) {
      return jsonError("Exchange request not found.", 404);
    }

    if (
      reqRecord.status !== "AWAITING_USD_PAYMENT" &&
      reqRecord.status !== "SUBMITTED"
    ) {
      return jsonError(
        "Payment submission is only accepted for requests awaiting USD payment.",
        400
      );
    }

    const settings = await getPlatformSettingsSafe();
    if (settings.requirePaymentProof && !input.proofUrl) {
      return jsonError("Uploading payment confirmation proof is required.", 400);
    }

    if (new Prisma.Decimal(input.amountUsd).toFixed(2) !== reqRecord.usdAmount.toFixed(2)) {
      return jsonError(
        `Submitted payment amount must exactly match $${reqRecord.usdAmount.toFixed(2)}.`,
        400
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          exchangeRequestId: reqRecord.id,
          paymentProvider: input.paymentProvider,
          paymentReference: input.paymentReference,
          amount: reqRecord.usdAmount,
          proofUrl: input.proofUrl ?? null,
          proofFileName: input.proofFileName ?? null,
          proofMimeType: input.proofMimeType ?? null,
          verificationStatus: "SUBMITTED",
          idempotencyKey: input.idempotencyKey ?? null,
        },
      });

      const updatedReq = await tx.exchangeRequest.update({
        where: { id: reqRecord.id },
        data: {
          status: "UNDER_VERIFICATION",
          paymentStatus: "SUBMITTED",
        },
      });

      await tx.transactionHistory.createMany({
        data: [
          {
            exchangeRequestId: reqRecord.id,
            oldStatus: reqRecord.status,
            newStatus: "PAYMENT_SUBMITTED",
            changedById: session.id,
            changedByRole: "CUSTOMER",
            note: `Payment reference ${input.paymentReference} submitted via ${input.paymentProvider}.`,
            visibleToCustomer: true,
          },
          {
            exchangeRequestId: reqRecord.id,
            oldStatus: "PAYMENT_SUBMITTED",
            newStatus: "UNDER_VERIFICATION",
            changedByRole: "SYSTEM",
            note: "Awaiting independent verification against authorized settlement records.",
            visibleToCustomer: true,
          },
        ],
      });

      return { payment, request: updatedReq };
    });

    await createNotification({
      userId: session.id,
      email: session.email,
      title: `Payment Submitted for ${reqRecord.referenceCode}`,
      message: `We received payment reference ${input.paymentReference}. Independent verification is underway.`,
      type: "PAYMENT",
      relatedRequestId: reqRecord.id,
    });

    await notifyAllAdmins({
      title: `Payment Verification Required (${reqRecord.referenceCode})`,
      message: `${session.name} submitted payment reference ${input.paymentReference} ($${reqRecord.usdAmount.toFixed(2)}). Verify against partner settlement records.`,
      relatedRequestId: reqRecord.id,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

