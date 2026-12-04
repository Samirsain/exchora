import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { verifyPaymentSchema } from "@/lib/validations/schemas";
import { getPrivateDocumentUrl } from "@/lib/storage/documents";
import { createNotification } from "@/lib/notifications/service";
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

    const payments = await prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        exchangeRequest: {
          select: {
            id: true,
            referenceCode: true,
            usdAmount: true,
            netInr: true,
            status: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        verifiedBy: { select: { id: true, name: true, email: true } },
      },
      take: 100,
    });

    const enriched = await Promise.all(
      payments.map(async (p) => ({
        ...p,
        proofSignedUrl: p.proofUrl ? await getPrivateDocumentUrl(p.proofUrl) : null,
      }))
    );

    return jsonOk({ payments: enriched });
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
    const input = verifyPaymentSchema.parse(body);

    if (input.idempotencyKey) {
      const existingAction = await prisma.payment.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
      });
      if (existingAction && existingAction.verificationStatus !== "SUBMITTED") {
        return jsonOk({ payment: existingAction });
      }
    }

    const payment = await prisma.payment.findUnique({
      where: { id: input.paymentId },
      include: {
        exchangeRequest: {
          include: { user: { select: { id: true, email: true, name: true } } },
        },
      },
    });

    if (!payment) {
      return jsonError("Payment record not found.", 404);
    }

    if (payment.verificationStatus === "VERIFIED" && input.action === "VERIFY") {
      return jsonOk({ payment });
    }

    const isVerify = input.action === "VERIFY";
    const nextPaymentStatus = isVerify ? "VERIFIED" : "REJECTED";
    const nextRequestStatus = isVerify ? "PAYMENT_VERIFIED" : "AWAITING_USD_PAYMENT";

    const updated = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          verificationStatus: nextPaymentStatus,
          providerRecordNote: input.providerRecordNote,
          rejectionReason: isVerify ? null : input.rejectionReason || input.providerRecordNote,
          verifiedById: admin.id,
          verifiedAt: new Date(),
        },
      });

      const updatedReq = await tx.exchangeRequest.update({
        where: { id: payment.exchangeRequestId },
        data: {
          paymentStatus: nextPaymentStatus,
          status: nextRequestStatus,
          adminNoteVisible: isVerify
            ? "USD payment independently verified against settlement records."
            : `Payment proof rejected: ${input.rejectionReason || input.providerRecordNote}`,
        },
      });

      await tx.transactionHistory.create({
        data: {
          exchangeRequestId: payment.exchangeRequestId,
          oldStatus: payment.exchangeRequest.status,
          newStatus: nextRequestStatus,
          changedById: admin.id,
          changedByRole: "ADMIN",
          note: isVerify
            ? `Payment verified (${input.providerRecordNote}).`
            : `Payment proof rejected (${input.rejectionReason || input.providerRecordNote}).`,
          visibleToCustomer: true,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: isVerify ? "VERIFY_PAYMENT" : "REJECT_PAYMENT",
          entityType: "Payment",
          entityId: payment.id,
          ipAddress: getClientIp(request),
          metadata: {
            referenceCode: payment.exchangeRequest.referenceCode,
            paymentReference: payment.paymentReference,
            providerRecordNote: input.providerRecordNote,
          },
        },
      });

      return { payment: updatedPayment, request: updatedReq };
    });

    await createNotification({
      userId: payment.exchangeRequest.user.id,
      email: payment.exchangeRequest.user.email,
      title: isVerify
        ? `Payment Verified for ${payment.exchangeRequest.referenceCode}`
        : `Payment Verification Update (${payment.exchangeRequest.referenceCode})`,
      message: isVerify
        ? `Your USD payment has been independently verified. INR payout processing will begin shortly.`
        : `Your submitted payment proof could not be verified: ${input.rejectionReason || input.providerRecordNote}. Please resubmit valid proof.`,
      type: "PAYMENT",
      relatedRequestId: payment.exchangeRequestId,
    });

    return jsonOk(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

