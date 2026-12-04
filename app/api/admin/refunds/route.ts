import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireAdmin } from "@/lib/auth/session";
import { initiateRefundSchema } from "@/lib/validations/schemas";
import { createNotification } from "@/lib/notifications/service";
import { getClientIp } from "@/lib/security/rate-limit";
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
    const admin = await requireAdmin();

    const body = await request.json();
    const input = initiateRefundSchema.parse(body);

    const reqRecord = await prisma.exchangeRequest.findUnique({
      where: { id: input.exchangeRequestId },
      include: { user: { select: { id: true, email: true } } },
    });

    if (!reqRecord) {
      return jsonError("Exchange request not found.", 404);
    }

    const nextReqStatus =
      input.status === "COMPLETED" ? "REFUNDED" : "REFUND_PENDING";

    const result = await prisma.$transaction(async (tx) => {
      const refund = await tx.refund.create({
        data: {
          exchangeRequestId: reqRecord.id,
          reason: input.reason,
          amountUsd: new Prisma.Decimal(input.amountUsd.toFixed(2)),
          refundReference: input.refundReference || null,
          status: input.status,
          notes: input.notes || null,
          processedById: admin.id,
          processedAt: input.status === "COMPLETED" ? new Date() : null,
        },
      });

      const updatedReq = await tx.exchangeRequest.update({
        where: { id: reqRecord.id },
        data: {
          status: nextReqStatus,
          adminNoteVisible:
            input.status === "COMPLETED"
              ? `Refund of $${input.amountUsd.toFixed(2)} completed (Ref: ${input.refundReference || "Processed"}).`
              : `Refund initiated: ${input.reason}`,
        },
      });

      await tx.transactionHistory.create({
        data: {
          exchangeRequestId: reqRecord.id,
          oldStatus: reqRecord.status,
          newStatus: nextReqStatus,
          changedById: admin.id,
          changedByRole: "ADMIN",
          note: `Refund ${input.status.toLowerCase()}: ${input.reason}`,
          visibleToCustomer: true,
        },
      });

      await tx.adminActivityLog.create({
        data: {
          adminId: admin.id,
          action: "PROCESS_REFUND",
          entityType: "Refund",
          entityId: refund.id,
          ipAddress: getClientIp(request),
          metadata: {
            referenceCode: reqRecord.referenceCode,
            amountUsd: input.amountUsd.toFixed(2),
            status: input.status,
          },
        },
      });

      return { refund, request: updatedReq };
    });

    await createNotification({
      userId: reqRecord.user.id,
      email: reqRecord.user.email,
      title: `Refund Update — ${reqRecord.referenceCode}`,
      message: `Your refund status is ${input.status}: ${input.reason}.`,
      type: "REFUND",
      relatedRequestId: reqRecord.id,
    });

    return jsonOk(result, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

